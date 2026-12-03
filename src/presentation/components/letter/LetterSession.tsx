"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { designSpread } from "@/application/use-cases/designSpread";
import { checkSituation } from "@/domain/spread/design/spreadDesign";
import { createClientId } from "@/presentation/components/spread/useSpreadSession";
import {
  letterReducer,
  FIRST_LETTER_STATE,
  type LetterState,
} from "@/presentation/components/letter/letter";
import { useAtelierServices } from "@/presentation/services/atelierServices";

export interface LetterHandle {
  readonly state: LetterState;
  readonly edit: (situation: string) => void;
  /** Checks the situation, then asks the designer. */
  readonly design: () => void;
  readonly cancel: () => void;
  /** The reply has been opened; it is not opened again this visit. */
  readonly open: () => void;
  readonly read: () => void;
  readonly leaveTable: () => void;
  readonly describeAgain: () => void;
}

/**
 * The letter page as one small machine, kept for the whole visit: the
 * reader can turn to other pages and come back to what they wrote and what
 * was designed. It lives in memory only, so a reload or a new visit starts
 * afresh, and nothing is stored on the device.
 */
function useLetterSession(createId: () => string): LetterHandle {
  const { spreadDesigner } = useAtelierServices();
  const [state, dispatch] = useReducer(letterReducer, FIRST_LETTER_STATE);
  const asking = useRef<AbortController>(undefined);

  // A design still on its way is let go only when the visit ends.
  useEffect(() => () => asking.current?.abort(), []);

  const design = useCallback(() => {
    const checked = checkSituation(state.situation);
    if (!checked.ok) {
      dispatch({ type: "refuse", problem: checked.code });
      return;
    }
    const controller = new AbortController();
    asking.current?.abort();
    asking.current = controller;
    dispatch({ type: "design" });
    void designSpread(
      checked.situation,
      { designer: spreadDesigner, createId },
      controller.signal,
    ).then((outcome) => {
      if (asking.current === controller) dispatch({ type: "answer", outcome });
    });
  }, [state.situation, spreadDesigner, createId]);

  const cancel = useCallback(() => {
    asking.current?.abort();
    asking.current = undefined;
    dispatch({ type: "cancel" });
  }, []);

  const edit = useCallback(
    (situation: string) => dispatch({ type: "edit", situation }),
    [],
  );
  const open = useCallback(() => dispatch({ type: "open" }), []);
  const read = useCallback(() => dispatch({ type: "read" }), []);
  const leaveTable = useCallback(() => dispatch({ type: "leave-table" }), []);
  const describeAgain = useCallback(
    () => dispatch({ type: "describe-again" }),
    [],
  );
  return useMemo(
    () => ({
      state,
      edit,
      design,
      cancel,
      open,
      read,
      leaveTable,
      describeAgain,
    }),
    [state, edit, design, cancel, open, read, leaveTable, describeAgain],
  );
}

const LetterContext = createContext<LetterHandle | undefined>(undefined);

/** Holds the letter page for the visit; the book wraps its pages in it. */
export function LetterSessionProvider({
  children,
  createId = createClientId,
}: {
  readonly children: ReactNode;
  /** Ids for designed spreads, e.g. fixed in tests. */
  readonly createId?: () => string;
}) {
  const session = useLetterSession(createId);
  return <LetterContext value={session}>{children}</LetterContext>;
}

/** The letter page kept for this visit. */
export function useLetter(): LetterHandle {
  const session = useContext(LetterContext);
  if (!session) {
    throw new Error(
      "useLetter needs a LetterSessionProvider around the page; AtelierBook provides one.",
    );
  }
  return session;
}
