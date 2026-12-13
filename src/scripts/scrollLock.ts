let scrollLocked = false;
let savedHtmlOverflow = '';
let savedHtmlOverscroll = '';
let savedBodyOverflow = '';
let savedBodyPaddingRight = '';
let savedHeaderRight = '';

/**
 * Locks document scrolling while a native modal dialog is open and compensates
 * for the hidden scrollbar width so fixed elements do not shift horizontally.
 */
export function lockPageScroll(): void {
  if (scrollLocked) return;

  const scrollbarWidth =
    window.innerWidth - document.documentElement.clientWidth;
  const header = document.querySelector('header.fixed') as HTMLElement | null;

  savedHtmlOverflow = document.documentElement.style.overflow;
  savedHtmlOverscroll = document.documentElement.style.overscrollBehavior;
  savedBodyOverflow = document.body.style.overflow;
  savedBodyPaddingRight = document.body.style.paddingRight;
  savedHeaderRight = header ? header.style.right : '';

  if (scrollbarWidth > 0) {
    document.body.style.paddingRight = `${scrollbarWidth}px`;
    if (header) header.style.right = `${scrollbarWidth}px`;
  }

  document.documentElement.style.overflow = 'hidden';
  document.documentElement.style.overscrollBehavior = 'none';
  document.body.style.overflow = 'hidden';
  scrollLocked = true;
}

/**
 * Restores document scrolling and layout offsets after a modal closes.
 */
export function unlockPageScroll(): void {
  if (!scrollLocked) return;

  const header = document.querySelector('header.fixed') as HTMLElement | null;

  document.documentElement.style.overflow = savedHtmlOverflow;
  document.documentElement.style.overscrollBehavior = savedHtmlOverscroll;
  document.body.style.overflow = savedBodyOverflow;
  document.body.style.paddingRight = savedBodyPaddingRight;
  if (header) header.style.right = savedHeaderRight;
  scrollLocked = false;
}
