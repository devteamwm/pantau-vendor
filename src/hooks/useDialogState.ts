import { useCallback, useState } from 'react';

interface DialogState<T> {
  open: boolean;
  item?: T;
}

export function useDialogState<T>() {
  const [state, setState] = useState<DialogState<T>>({ open: false });

  const show = useCallback((item?: T) => setState({ open: true, item }), []);
  const setOpen = useCallback(
    (open: boolean) => setState((previous) => ({ ...previous, open })),
    [],
  );

  return { open: state.open, item: state.item, show, setOpen };
}