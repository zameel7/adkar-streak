import { useWindowDimensions } from 'react-native';

/** Windows at least this wide (tablets, large split views) get the tablet layout. */
const WIDE_MIN_WIDTH = 700;
const SIDEBAR_EXPANDED_MIN_WIDTH = 1100;

/**
 * Layout for the current window. It follows the window, not the device, because
 * a tablet can rotate and can also show the app in a phone-sized window.
 */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const isWide = width >= WIDE_MIN_WIDTH;
  const sidebarExpanded = width >= SIDEBAR_EXPANDED_MIN_WIDTH;
  const sidebarWidth = !isWide ? 0 : sidebarExpanded ? 232 : 96;
  /** Width of a tab screen, beside the sidebar. */
  const contentWidth = width - sidebarWidth;
  return {
    width,
    height,
    isWide,
    isLandscape: width > height,
    sidebarExpanded,
    sidebarWidth,
    contentWidth,
    /** Room for two columns of cards on a tab screen. */
    twoColumns: contentWidth >= 840,
    /** Side padding that keeps a tab screen's content in a centred column. */
    gutter: (min: number, maxColumn: number) => Math.max(min, (contentWidth - maxColumn) / 2),
  };
}
