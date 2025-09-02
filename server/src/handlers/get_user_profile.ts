import { type UserProfile } from '../schema';

export const getUserProfile = async (userId: number): Promise<UserProfile | null> => {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is fetching a single user profile by ID from the database.
    // It should return null if the user doesn't exist.
    return Promise.resolve({
        id: userId,
        name: 'Sample User',
        age: 25,
        bio: 'Sample bio',
        profile_picture: null,
        created_at: new Date()
    } as UserProfile);
};