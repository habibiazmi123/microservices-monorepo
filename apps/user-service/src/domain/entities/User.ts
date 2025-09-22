export class User {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly name: string,
    public readonly createdAt: Date = new Date(),
    public readonly updatedAt: Date = new Date()
  ) {}

  static create(email: string, name: string): Omit<User, 'id' | 'createdAt' | 'updatedAt'> {
    return {
      email,
      name
    } as Omit<User, 'id' | 'createdAt' | 'updatedAt'>;
  }

  static forPrisma(prismaUser: any): User {
    return new User(
      prismaUser.id,
      prismaUser.email,
      prismaUser.name,
      prismaUser.createdAt,
      prismaUser.updatedAt
    )
  }
}