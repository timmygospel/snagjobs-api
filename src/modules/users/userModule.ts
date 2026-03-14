import pool from '@infra/database/client';
import { UserRepository } from './infra/UserRepository';
import { FindOrCreateUserUseCase } from './useCases/findOrCreateUser/FindOrCreateUserUseCase';

/**
 * Composition root for the users module.
 *
 * Wires together the infrastructure (UserRepository) and application layer
 * (FindOrCreateUserUseCase) and exports the singleton use case instance.
 * Other modules (e.g. the authenticate middleware) import from here rather
 * than instantiating their own copies.
 */
const userRepository = new UserRepository(pool);

export const findOrCreateUserUseCase = new FindOrCreateUserUseCase(userRepository);
