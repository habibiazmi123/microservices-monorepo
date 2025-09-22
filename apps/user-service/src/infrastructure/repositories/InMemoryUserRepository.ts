import { User } from '../../domain/entities/User';
import { UserRepository } from '../../domain/repositories/UserRepository';

export class InMemoryUserRepository implements UserRepository {
  private users: User[] = [];

  async save(user: User): Promise<User> {
    this.users.push(user);
    return user;
  }

  async findById(id: string): Promise<User | null> {
    return this.users.find(user => user.id === id) || null;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.users.find(user => user.email === email) || null;
  }

  async findAll(): Promise<User[]> {
    return [...this.users];
  }

  async update(id: string, userData: Partial<Pick<User, 'email' | 'name'>>): Promise<User | null> {
    const user = this.users.find(user => user.id === id);
    if(!user) return null;
    
    Object.assign(user, userData)
    return user;
  }

  async delete(id: string): Promise<boolean> {
    const index = this.users.findIndex(u => u.id === id)
    if (index === -1) return false

    this.users.splice(index, 1)
    return true;
  }
}