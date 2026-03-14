import { User } from '../../domain/User';
import { IUserRepository } from '../../repositories/IUserRepository';

/**
 * Input data extracted from a verified JWT to identify or register a user.
 */
export interface FindOrCreateUserDTO {
  /** The `sub` claim from the OAuth token – stable identifier for the identity. */
  oauthSubject: string;
  /** Email address from the token claims (may be empty string if not provided). */
  email: string;
  /** Display name from the token claims (may be empty string if not provided). */
  name: string;
}

/**
 * FindOrCreateUserUseCase
 *
 * Looks up an existing user by their OAuth subject.
 * If no record exists, creates a new one with the claims from the token.
 * This is called on every authenticated request so the mapping between
 * the external identity and the internal user record is always current.
 */
export class FindOrCreateUserUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  /**
   * Executes the use case.
   * Returns the existing user if found, otherwise creates and returns a new one.
   */
  async execute(dto: FindOrCreateUserDTO): Promise<User> {
    const existing = await this.userRepository.findByOAuthSubject(dto.oauthSubject);

    if (existing) {
      return existing;
    }

    return this.userRepository.create({
      oauthSubject: dto.oauthSubject,
      email: dto.email,
      name: dto.name,
    });
  }
}
