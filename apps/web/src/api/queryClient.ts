import { isEmptyRecording, toErrorMessage } from '@/helpers';
import axios from 'axios';
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

const showError = (error: unknown) => {
  if (isEmptyRecording(error) || axios.isCancel(error)) return;
  toast.error(toErrorMessage(error));
};

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: showError }),
  mutationCache: new MutationCache({ onError: showError }),
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: (count) => count < 2,
    },
  },
});
