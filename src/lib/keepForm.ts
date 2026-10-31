import { startTransition, type FormEvent } from "react";

// Submit to a useActionState action without React's automatic form reset, so a failed submit keeps everything typed.
export const keepForm = (action: (data: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
  startTransition(() => action(data));
};
