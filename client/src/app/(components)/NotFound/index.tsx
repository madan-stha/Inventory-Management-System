import Link from "next/link";
import { buttonClass } from "@/app/(components)/Button";

type NotFoundProps = {
  title: string;
  href: string;
  linkLabel: string;
};

/** Shown in place of a page whose record doesn't exist. */
const NotFound = ({ title, href, linkLabel }: NotFoundProps) => (
  <div className="py-16 text-center">
    <p className="font-display text-2xl font-semibold">{title}</p>
    <Link href={href} className={`${buttonClass()} mt-5`}>
      {linkLabel}
    </Link>
  </div>
);

export default NotFound;
