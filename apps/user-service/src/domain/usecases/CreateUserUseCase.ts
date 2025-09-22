import { User } from '../entities/User';
import { UserRepository } from '../repositories/UserRepository';
import { messageBroker } from '@monorepo/messaging';
import { UserCreatedMessage } from '@monorepo/shared-types';

export class CreateUserUseCase {
  constructor(private userRepository: UserRepository) {}

  async execute(email: string, name: string): Promise<User> {
    // Check if user already exists
    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new Error('User already exists');
    }

    // Create new user
    const userData = User.create(email, name);
    const savedUser = await this.userRepository.save(userData);

    // Publish user created event
    const message: UserCreatedMessage = {
      type: 'user.created',
      data: {
        userId: savedUser.id,
        email: savedUser.email,
        name: savedUser.name
      }
    };

    await messageBroker.publishMessage('user.events', 'user.created', message);

    return savedUser;
  }
}