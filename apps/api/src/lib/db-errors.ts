import { AppError } from './errors';

type PgError = {
  code?: string;
  constraint?: string;
};

export function rethrowDbError(error: unknown): never {
  const pgError = error as PgError;

  if (pgError?.code === '23505') {
    throw new AppError(409, 'DUPLICATE', 'Ya existe un registro con esos datos.');
  }

  if (pgError?.code === '23503') {
    throw new AppError(
      409,
      'REGISTRO_EN_USO',
      'No se puede completar la operación porque el registro está en uso.',
    );
  }

  if (pgError?.code === '23514') {
    throw new AppError(400, 'DATOS_INVALIDOS', 'Los datos no cumplen una restricción.');
  }

  throw error;
}
