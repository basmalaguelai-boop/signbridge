import { useCallback, useEffect, useRef } from "react";

const PAUSE_MS = 1100;
const REPEAT_MS = 1300;

// Letters come one handshape at a time and a whole sign comes at once. Letters
// collect into a word; a short pause (or a whole sign) ends it and sends it on.
export default function useSpellToWords(send) {
  const buffer = useRef("");
  const timer = useRef(null);
  const last = useRef({ token: "", at: 0 });

  const flush = useCallback(() => {
    const word = buffer.current;
    buffer.current = "";
    if (word) send(word);
  }, [send]);

  const push = useCallback(
    (token) => {
      if (!token) return;
      if (timer.current) clearTimeout(timer.current);

      // A hand held in one shape must not write the same letter over and over.
      const now = Date.now();
      if (token === last.current.token && now - last.current.at < REPEAT_MS) {
        last.current.at = now;
        timer.current = setTimeout(flush, PAUSE_MS);
        return;
      }
      last.current = { token, at: now };

      if (token.length > 1) {
        flush();
        send(token);
        return;
      }

      buffer.current = `${buffer.current}${token}`.slice(0, 24);
      timer.current = setTimeout(flush, PAUSE_MS);
    },
    [flush, send],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return push;
}