import React from "react";
import { ChangeBadge } from "./format";

type StatDetail = {
  title: string;
  amount: string;
  /** Percent change vs the previous period; omit for point-in-time figures. */
  change?: number | null;
  /** For costs: a rise is shown in red. */
  invert?: boolean;
};
type StatProps = {
  title: string;
  primaryIcon: React.ReactNode;
  details: StatDetail[];
  dateRange: string;
};

const StatCard = ({ title, primaryIcon, details, dateRange }: StatProps) => {
  return (
    <div className="md:row-span-1 xl:row-span-2 bg-white col-span-1 shadow-md rounded-2xl flex flex-col justify-between">
      {/* HEADER */}
      <div>
        <div className="flex justify-between items-center gap-2 mb-2 px-5 pt-5">
          <h2 className="font-semibold text-lg text-gray-700">{title}</h2>
          <span className="text-xs text-gray-400 text-right">{dateRange}</span>
        </div>
        <hr />
      </div>
      {/* BODY */}
      <div className="flex mb-6 items-center justify-around gap-5 px-5">
        <div className="rounded-full p-5 bg-blue-50 border-sky-300 border-[1px]">
          {primaryIcon}
        </div>
        <div className="flex-1">
          {details.map((detail, index) => (
            <React.Fragment key={detail.title}>
              <div className="grid grid-cols-[1fr_auto_4.5rem] items-center gap-3 my-4">
                <span className="text-gray-500">{detail.title}</span>
                <span className="font-bold text-gray-800">{detail.amount}</span>
                <span className="text-right">
                  {detail.change !== undefined && (
                    <ChangeBadge
                      change={detail.change}
                      invert={detail.invert}
                    />
                  )}
                </span>
              </div>
              {index < details.length - 1 && <hr />}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StatCard;
