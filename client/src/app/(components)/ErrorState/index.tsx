import { CircleAlert, RefreshCw } from "lucide-react";
import Button from "@/app/(components)/Button";

type ErrorStateProps = {
  /** What failed, e.g. "Couldn't load the dashboard." */
  title: string;
  onRetry: () => void;
};

const ErrorState = ({ title, onRetry }: ErrorStateProps) => (
  <div
    role="alert"
    className="flex gap-3 rounded-card bg-danger-soft p-4 text-danger"
  >
    <CircleAlert className="h-5 w-5 shrink-0" aria-hidden />
    <div>
      <p className="font-semibold">{title}</p>
      <p className="mt-0.5 text-ink">
        The server didn&apos;t answer. Check that it&apos;s running, then try
        again.
      </p>
      <Button onClick={onRetry} className="mt-3">
        <RefreshCw className="h-3.5 w-3.5" aria-hidden />
        Retry
      </Button>
    </div>
  </div>
);

export default ErrorState;
