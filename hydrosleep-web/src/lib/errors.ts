import { isAxiosError } from 'axios';

interface ApiErrorBody {
  message?: string;
  issues?: { message?: string }[];
}

export function getErrorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    if (!err.response) return 'Sem conexão com o servidor. Verifique sua internet.';
    const data = err.response.data as ApiErrorBody | undefined;
    const issue = data?.issues?.[0]?.message;
    if (issue) return `${data?.message ?? 'Dados inválidos'}: ${issue}`;
    return data?.message ?? 'Algo deu errado. Tente novamente.';
  }
  return 'Algo deu errado. Tente novamente.';
}
