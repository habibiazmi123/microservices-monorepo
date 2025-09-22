import prisma from "../database/prisma";
import { User } from "../../domain/entities/User";
import { UserRepository } from "../../domain/repositories/UserRepository";

export class PrismaUserRepository implements UserRepository {
  async save(userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
    const prismaUser = await prisma.user.create({
      data: {
        email: userData.email,
        name: userData.name
      }
    })
    
    return User.forPrisma(prismaUser)
  }
  
  async findById(id: string): Promise<User | null> {
    const prismaUser = await prisma.user.findUnique({
      where: {id}
    })

    return prismaUser ? User.forPrisma(prismaUser) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const prismaUser = await prisma.user.findUnique({
      where: {email}
    })

    return prismaUser ? User.forPrisma(prismaUser) : null;
  }

  async findAll(): Promise<User[]> {
    const prismaUsers = await prisma.user.findMany({
      orderBy: {createdAt: 'desc'}
    })

    return prismaUsers.map(User.forPrisma)
  }

  async update(id: string, userData: Partial<Pick<User, 'email' | 'name'>>): Promise<User | null> {
    try {
      const prismaUser = await prisma.user.update({
        where: {id},
        data: userData
      })

      return User.forPrisma(prismaUser)
    } catch (error) {
      return null;
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      await prisma.user.delete({
        where: {id}
      })
      return true
    } catch (error) {
      return false;
    }
  }
}