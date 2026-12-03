import { createContext, useContext } from "react";

export const ConcertDetailReadOnly = createContext(false);

export function useConcertDetailReadOnly() {
  return useContext(ConcertDetailReadOnly);
}
