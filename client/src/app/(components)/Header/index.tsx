import React from "react";

type HeaderProps = {
  name: string;
};

const Header = ({ name }: HeaderProps) => {
  return (
    <h1 className="font-display text-3xl font-semibold text-ink">{name}</h1>
  );
};

export default Header;
