import { FindOrCreateUserUseCase } from '../FindOrCreateUserUseCase';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { User } from '../../../domain/User';

/**
 * Unit tests for FindOrCreateUserUseCase.
 * The repository is fully mocked so no database is needed.
 */

const mockUser: User = {
  id: 'user-uuid-1',
  oauthSubject: 'oauth|abc123',
  role: 'customer',
  email: 'alice@example.com',
  name: 'Alice',
  createdAt: new Date('2024-01-01'),
};

// Build a mock repository using jest.fn() for each method
function buildMockRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    findByOAuthSubject: jest.fn(),
    create: jest.fn(),
    ...overrides,
  };
}

describe('FindOrCreateUserUseCase', () => {
  it('returns the existing user when found by oauth subject', async () => {
    // Arrange
    const repo = buildMockRepo({
      findByOAuthSubject: jest.fn().mockResolvedValue(mockUser),
    });
    const useCase = new FindOrCreateUserUseCase(repo);

    // Act
    const result = await useCase.execute({
      oauthSubject: 'oauth|abc123',
      email: 'alice@example.com',
      name: 'Alice',
    });

    // Assert
    expect(result).toEqual(mockUser);
    expect(repo.findByOAuthSubject).toHaveBeenCalledWith('oauth|abc123');
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('creates and returns a new user when no record exists', async () => {
    // Arrange
    const repo = buildMockRepo({
      findByOAuthSubject: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue(mockUser),
    });
    const useCase = new FindOrCreateUserUseCase(repo);

    // Act
    const result = await useCase.execute({
      oauthSubject: 'oauth|abc123',
      email: 'alice@example.com',
      name: 'Alice',
    });

    // Assert
    expect(result).toEqual(mockUser);
    expect(repo.create).toHaveBeenCalledWith({
      oauthSubject: 'oauth|abc123',
      email: 'alice@example.com',
      name: 'Alice',
    });
  });
});
