import { useState } from "react";
import { Menu, MenuItem } from "@mui/material";
import {
  Archive,
  Diff,
  MoreHorizontal,
  PackagePlus,
  Pencil,
  ShoppingCart,
} from "lucide-react";
import type { Product } from "@inventory/shared";
import Button from "@/app/(components)/Button";
import { useHasRole } from "@/lib/useCurrentUser";
import type { MovementMode } from "./StockMovementModal";

type ProductActionsProps = {
  product: Product;
  onRecord: (mode: MovementMode) => void;
  onEdit: () => void;
  onArchive: () => void;
};

/** A button row; on phones a bar above the tabs, with the rest in the menu. */
const ProductActions = ({
  product,
  onRecord,
  onEdit,
  onArchive,
}: ProductActionsProps) => {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const choose = (action: () => void) => () => {
    setMenuAnchor(null);
    action();
  };
  const canManage = useHasRole("MANAGER");
  const isOutOfStock = product.stockQuantity === 0;

  return (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 flex gap-2 border-t border-line bg-surface px-4 py-3 md:static md:mt-4 md:flex-wrap md:border-0 md:p-0">
      <Button
        variant="primary"
        onClick={() => onRecord("sale")}
        disabled={isOutOfStock}
        title={isOutOfStock ? "Out of stock" : undefined}
        className="flex-1 md:flex-none"
      >
        <ShoppingCart className="h-4 w-4" aria-hidden />
        Record sale
      </Button>
      <Button
        onClick={() => onRecord("purchase")}
        aria-label="Record purchase"
        className="flex-1 md:flex-none"
      >
        <PackagePlus className="h-4 w-4" aria-hidden />
        <span className="hidden md:inline">Record purchase</span>
        <span className="md:hidden">Purchase</span>
      </Button>
      <Button
        onClick={() => onRecord("adjustment")}
        className="!hidden md:!inline-flex"
      >
        <Diff className="h-4 w-4" aria-hidden />
        Adjust
      </Button>
      {canManage && (
        <Button onClick={onEdit} className="!hidden md:!inline-flex">
          <Pencil className="h-4 w-4" aria-hidden />
          Edit
        </Button>
      )}
      <Button
        onClick={(e) => setMenuAnchor(e.currentTarget)}
        aria-label="More actions"
        aria-haspopup="menu"
        aria-expanded={Boolean(menuAnchor)}
        // Without Archive, everything in the menu has its own button from md up.
        className={canManage ? "" : "md:!hidden"}
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden />
      </Button>
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
      >
        <MenuItem
          onClick={choose(() => onRecord("adjustment"))}
          className="gap-2.5 md:!hidden"
        >
          <Diff className="h-4 w-4" aria-hidden />
          Adjust stock
        </MenuItem>
        {canManage && (
          <MenuItem onClick={choose(onEdit)} className="gap-2.5 md:!hidden">
            <Pencil className="h-4 w-4" aria-hidden />
            Edit
          </MenuItem>
        )}
        {canManage && (
          <MenuItem onClick={choose(onArchive)} className="gap-2.5">
            <Archive className="h-4 w-4" aria-hidden />
            Archive
          </MenuItem>
        )}
      </Menu>
    </div>
  );
};

export default ProductActions;
