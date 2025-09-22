import { Request, Response } from 'express';
import { z } from 'zod';
import { CreateUserUseCase } from '../../domain/usecases/CreateUserUseCase';
import { UserRepository } from '../../domain/repositories/UserRepository';

const createUserSchema = z.object({
  email: z.email(),
  name: z.string().min(1)
});

const updateUserSchema = z.object({
  email: z.email().optional(),
  name: z.string().min(1).optional(),
}).refine(data => data.email || data.name, {
  message: "At least one field must be provided"
})

export class UserController {
  constructor(private userRepository: UserRepository) {}

  async createUser(req: Request, res: Response): Promise<void> {
    try {
      const { email, name } = createUserSchema.parse(req.body);
      
      const createUserUseCase = new CreateUserUseCase(this.userRepository);
      const user = await createUserUseCase.execute(email, name);

      res.status(201).json({
        success: true,
        data: user
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getUsers(req: Request, res: Response): Promise<void> {
    try {
      const users = await this.userRepository.findAll();
      res.json({
        success: true,
        data: users,
        count: users.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to fetch users'
      });
    }
  }

  async getUserById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const user = await this.userRepository.findById(id);
      
      if (!user) {
        res.status(404).json({
          success: false,
          error: 'User not found'
        });
        return;
      }

      res.json({
        success: true,
        data: user
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to fetch user'
      });
    }
  }

  async updateUser(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updateData = updateUserSchema.parse(req);

      const updateUser = await this.userRepository.update(id, updateData);

      if(!updateUser) {
        res.status(404).json({
          success: false,
          error: 'User not found'
        });
        return;
      }

      res.json({
        success: true,
        data: updateUser
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to update user'
      });
    }
  }

  async deleteUser(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const deleteUser = await this.userRepository.delete(id)

      if(!deleteUser) {
        res.status(404).json({
          success: false,
          error: 'User not found'
        });
        return;
      }

      res.status(204).json({
        success: true
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to delete user'
      });
    }
  }
}