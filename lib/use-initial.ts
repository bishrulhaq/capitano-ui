"use client";
import { useState } from "react";

// State that starts from a prop, and follows that prop when it is changed.
export function useInitial<T>(initial: T) {
  const [value, set] = useState(initial);
  const [from, setFrom] = useState(initial);
  if (!Object.is(from, initial)) {
    setFrom(initial);
    set(initial);
  }
  return [value, set] as const;
}
