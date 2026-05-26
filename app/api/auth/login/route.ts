import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getUsersCollection, getDatabase } from '@/lib/models';
import { createSession, setSessionCookie } from '@/lib/session';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Validate password length
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    const usersCollection = await getUsersCollection();
    
    // Check if user exists
    let user = await usersCollection.findOne({ email });
    
    if (user) {
      // User exists - verify password
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return NextResponse.json(
          { error: 'Invalid credentials' },
          { status: 401 }
        );
      }
    } else {
      // User doesn't exist - create new user
      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = {
        email,
        password: hashedPassword,
        username: email.split('@')[0], // Use email prefix as username
        createdAt: new Date(),
      };
      
      await usersCollection.insertOne(newUser);
      user = { ...newUser, _id: newUser._id };
    }

    // Create session
    const token = createSession(
      user._id!.toString(),
      user.email,
      user.username
    );

    setSessionCookie(token);

    return NextResponse.json(
      { 
        success: true,
        message: 'Authentication successful',
        user: {
          id: user._id!.toString(),
          email: user.email,
          username: user.username,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500 }
    );
  }
}
