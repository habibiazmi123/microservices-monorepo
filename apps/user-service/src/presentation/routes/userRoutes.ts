import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { UserRepository } from '../../domain/repositories/UserRepository';

export function createUserRoutes(userRepository: UserRepository): Router {
  const router = Router();
  const userController = new UserController(userRepository);

  router.post('/users', (req, res) => userController.createUser(req, res));
  router.get('/users', (req, res) => userController.getUsers(req, res));
  router.get('/users/:id', (req, res) => userController.getUserById(req, res));
  router.put('/users/:id', (req, res) => userController.updateUser(req, res));
  router.delete('/users/:id', (req, res) => userController.deleteUser(req, res));

  return router;
}