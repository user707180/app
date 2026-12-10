import { useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { getApiErrorInfo, type ApiErrorInfo } from "../api/errors";
import { uploadProjectFile } from "../api/projects";
import type { Project } from "../api/types";
import { addFileToProjectCache, projectKeys } from "../projects/queries";
import { isPlaceable, planFreeSlotAssignments } from "./assignment";
import { isBusy, type RejectedFile, type StagedFile } from "./staged";
import { uploadReducer } from "./uploadReducer";
import { validateFile } from "./validation";

/** Two at a time: faster than one-by-one, gentle on shared hosting. */
const UPLOAD_CONCURRENCY = 2;

let nextStagedId = 0;

const fingerprint = (file: File) =>
  `${file.name}:${file.size}:${file.lastModified}`;

/** Prefer the API's field message ("The file failed to upload.") over a generic one. */
function describeUploadError(info: ApiErrorInfo): string {
  return (
    info.fieldErrors.file?.[0] ?? info.fieldErrors.position?.[0] ?? info.message
  );
}

interface QueuedUpload {
  id: string;
  file: File;
  previewUrl: string;
  position: number;
}

export function useUploadQueue(project: Project) {
  const queryClient = useQueryClient();
  const [items, dispatch] = useReducer(uploadReducer, []);
  const [rejected, setRejected] = useState<RejectedFile[]>([]);
  /** null = idle. */
  const [run, setRun] = useState<{ total: number; done: number } | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Leaving the page cancels in-flight uploads and frees the previews.
  useEffect(
    () => () => {
      controllerRef.current?.abort();
      for (const item of itemsRef.current) URL.revokeObjectURL(item.previewUrl);
    },
    [],
  );

  // Warn before a reload or tab close throws away images that aren't uploaded yet.
  const hasUnsentWork = items.length > 0;
  useEffect(() => {
    if (!hasUnsentWork) return undefined;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsentWork]);

  const addFiles = useCallback(
    (files: File[], position: number | null = null) => {
      const known = new Set(items.map((item) => fingerprint(item.file)));
      const accepted: StagedFile[] = [];
      const problems: RejectedFile[] = [];

      for (const file of files) {
        const problem = validateFile(file);
        if (problem) {
          problems.push({ name: file.name, reason: problem });
          continue;
        }
        const key = fingerprint(file);
        if (known.has(key)) {
          problems.push({ name: file.name, reason: "Already in the list." });
          continue;
        }
        known.add(key);
        nextStagedId += 1;
        accepted.push({
          id: `staged-${nextStagedId}`,
          file,
          previewUrl: URL.createObjectURL(file),
          position: null,
          status: "staged",
          progress: 0,
          error: null,
        });
      }

      setRejected(problems);
      if (accepted.length === 0) return;
      dispatch({ type: "add", items: accepted });

      // Chosen from a specific slot: that image goes straight into it.
      const [first] = accepted;
      if (position !== null && first && isPlaceable(position, project.files)) {
        dispatch({ type: "assign", id: first.id, position });
      }
    },
    [items, project.files],
  );

  const assign = useCallback(
    (id: string, position: number | null) => {
      if (position !== null && !isPlaceable(position, project.files)) return;
      dispatch({ type: "assign", id, position });
    },
    [project.files],
  );

  const unassign = useCallback(
    (id: string) => dispatch({ type: "assign", id, position: null }),
    [],
  );

  const fillFreeSlots = useCallback(() => {
    dispatch({
      type: "assignMany",
      assignments: planFreeSlotAssignments(items, project.files),
    });
  }, [items, project.files]);

  const remove = useCallback(
    (id: string) => {
      const item = items.find((entry) => entry.id === id);
      if (!item || isBusy(item)) return;
      URL.revokeObjectURL(item.previewUrl);
      dispatch({ type: "remove", id });
    },
    [items],
  );

  const clear = useCallback(() => {
    for (const item of items) {
      if (!isBusy(item)) URL.revokeObjectURL(item.previewUrl);
    }
    dispatch({ type: "clear" });
  }, [items]);

  const dismissRejected = useCallback(() => setRejected([]), []);

  const startUpload = useCallback(async () => {
    if (controllerRef.current) return; // already running

    const batch: QueuedUpload[] = [];
    for (const item of items) {
      if (
        item.position !== null &&
        (item.status === "staged" || item.status === "error")
      ) {
        batch.push({
          id: item.id,
          file: item.file,
          previewUrl: item.previewUrl,
          position: item.position,
        });
      }
    }
    if (batch.length === 0) return;

    const controller = new AbortController();
    controllerRef.current = controller;
    setRun({ total: batch.length, done: 0 });
    dispatch({ type: "queue", ids: batch.map((entry) => entry.id) });

    const waiting = [...batch];

    async function worker() {
      while (!controller.signal.aborted) {
        const entry = waiting.shift();
        if (!entry) return;
        dispatch({ type: "begin", id: entry.id });
        try {
          const saved = await uploadProjectFile(
            project.url,
            entry.file,
            entry.position,
            {
              signal: controller.signal,
              onProgress: (progress) =>
                dispatch({ type: "progress", id: entry.id, progress }),
            },
          );
          // Show it in its slot immediately, then drop the local copy.
          addFileToProjectCache(queryClient, project.url, saved);
          URL.revokeObjectURL(entry.previewUrl);
          dispatch({ type: "succeed", id: entry.id });
          setRun(
            (current) => current && { ...current, done: current.done + 1 },
          );
        } catch (error) {
          if (controller.signal.aborted) {
            dispatch({ type: "reset", ids: [entry.id] });
            return;
          }
          const info = getApiErrorInfo(error);
          dispatch({
            type: "fail",
            id: entry.id,
            message: describeUploadError(info),
          });
          // The session ended: every further request would fail the same way.
          if (info.status === 401) controller.abort();
        }
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(UPLOAD_CONCURRENCY, batch.length) }, () =>
        worker(),
      ),
    );

    // After a cancel, whatever never started goes back to "staged".
    dispatch({ type: "reset", ids: waiting.map((entry) => entry.id) });
    controllerRef.current = null;
    setRun(null);
    void queryClient.invalidateQueries({
      queryKey: projectKeys.detail(project.url),
    });
    void queryClient.invalidateQueries({ queryKey: projectKeys.lists });
  }, [items, project.url, queryClient]);

  const cancelUpload = useCallback(() => controllerRef.current?.abort(), []);

  const counts = useMemo(() => {
    let uploadable = 0;
    let unassigned = 0;
    let failed = 0;
    let removable = 0;
    for (const item of items) {
      if (isBusy(item)) continue;
      removable += 1;
      if (item.position === null) unassigned += 1;
      else uploadable += 1;
      if (item.status === "error") failed += 1;
    }
    return { uploadable, unassigned, failed, removable };
  }, [items]);

  return {
    items,
    rejected,
    run,
    isRunning: run !== null,
    counts,
    addFiles,
    assign,
    unassign,
    fillFreeSlots,
    remove,
    clear,
    dismissRejected,
    startUpload,
    cancelUpload,
  };
}

export type UploadQueue = ReturnType<typeof useUploadQueue>;
