import { useState } from "react";
import Button from "@/app/(components)/Button";
import { FormError } from "@/app/(components)/Field";
import { readApiError } from "@/lib/apiError";
import { useIsSlow, wakingMessage } from "@/lib/useIsSlow";
import { useGetSignInOptionsQuery, useOpenDemoMutation } from "@/state/api";

/** Lets visitors in without an account, where the API allows it. */
const DemoCard = ({ isSignedIn }: { isSignedIn: boolean }) => {
  const { data: options, isLoading } = useGetSignInOptionsQuery();
  const [openDemo, { isLoading: isOpening }] = useOpenDemoMutation();
  const [error, setError] = useState<string | null>(null);
  const isWaking = useIsSlow(isLoading);

  if (isWaking) {
    return (
      <p role="status" className="text-center text-muted">
        {wakingMessage}
      </p>
    );
  }
  if (!options?.demo) return null;

  const handleClick = async () => {
    setError(null);
    try {
      await openDemo().unwrap();
    } catch (err) {
      setError(
        readApiError(err, "Couldn't reach the server. Try again.").message
      );
    }
  };

  return (
    <section
      aria-labelledby="demo-title"
      className="flex flex-col gap-3 rounded-card border border-line bg-brand-soft p-5 md:p-6"
    >
      <div>
        <h2 id="demo-title" className="font-display text-xl font-semibold">
          Just looking?
        </h2>
        <p className="mt-1 text-muted">
          Explore a plant shop with two years of sample data. No account needed.
        </p>
      </div>
      {error && <FormError message={error} />}
      <Button
        variant="primary"
        onClick={handleClick}
        disabled={isOpening || isSignedIn}
      >
        {isOpening ? "Opening the demo..." : "Try the demo"}
      </Button>
    </section>
  );
};

export default DemoCard;
