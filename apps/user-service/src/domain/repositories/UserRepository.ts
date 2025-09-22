import { User } from '../entities/User';

export interface UserRepository {
  save(userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findAll(): Promise<User[]>;
  update(id: string, userData: Partial<Pick<User, 'email' | 'name'>>): Promise<User | null>;
  delete(id: string): Promise<boolean>;
}