import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type ProductView = "grid" | "list";

export interface InitialStateTypes {
  isSidebarCollapsed: boolean;
  isDarkMode: boolean;
  productView: ProductView;
}

const initialState: InitialStateTypes = {
  isSidebarCollapsed: false,
  isDarkMode: false,
  productView: "grid",
};

export const globalSlice = createSlice({
  name: "global",
  initialState,
  reducers: {
    setIsSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.isSidebarCollapsed = action.payload;
    },
    setIsDarkMode: (state, action: PayloadAction<boolean>) => {
      state.isDarkMode = action.payload;
    },
    setProductView: (state, action: PayloadAction<ProductView>) => {
      state.productView = action.payload;
    },
  },
});

export const { setIsSidebarCollapsed, setIsDarkMode, setProductView } =
  globalSlice.actions;

export default globalSlice.reducer;
