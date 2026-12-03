"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { designSpread } from "@/application/use-cases/designSpread";
import { checkSituation } from "@/domain/spread/design/spreadDesign";
import { createClientId } from "@/presentation/components/spread/useSpreadSession";
import {
  crystalBallReducer,
  FIRST_CRYSTAL_BALL_STATE,
  type CrystalBallState,
} from "@/presentation/components/crystal-ball/crystalBall";
import { useAtelierServices } from "@/presentation/services/atelierServices";

export interface CrystalBallHandle {
  readonly state: CrystalBallState;
  readonly edit: (situation: string) => void;
  /** Checks the situation, then asks the designer. */
  readonly design: () => void;
  readonly cancel: () => void;
  readonly read: () => void;
  readonly leaveTable: () => void;
  readonly describeAgain: () => void;
}

/**
 * The crystal ball's page as one small machine. Nothing is kept once the
 * page is left: the state lives as long as the page does.
 */
export function useCrystalBall(
  createId: () => string = createClientId,
): CrystalBallHandle {
  const { spreadDesigner } = useAtelierServices();
  const [state, dispatch] = useReducer(
    crystalBallReducer,
    FIRST_CRYSTAL_BALL_STATE,
  );
  const asking = useRef<AbortController>(undefined);

  // Leaving the page stops a design still on its way.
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

  return {
    state,
    edit: useCallback(
      (situation: string) => dispatch({ type: "edit", situation }),
      [],
    ),
    design,
    cancel,
    read: useCallback(() => dispatch({ type: "read" }), []),
    leaveTable: useCallback(() => dispatch({ type: "leave-table" }), []),
    describeAgain: useCallback(() => dispatch({ type: "describe-again" }), []),
  };
}
