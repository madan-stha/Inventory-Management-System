import { useState } from "react";

/** A number that lights up for a moment when it changes. */
const LiveNumber = ({ value }: { value: number }) => {
  const [shown, setShown] = useState(value);
  const [changes, setChanges] = useState(0);
  if (value !== shown) {
    setShown(value);
    setChanges(changes + 1);
  }
  return (
    // A new key starts the animation again.
    <span
      key={changes}
      className={changes > 0 ? "rounded-sm motion-safe:animate-changed" : ""}
    >
      {value.toLocaleString()}
    </span>
  );
};

export default LiveNumber;
