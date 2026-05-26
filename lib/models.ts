import { MongoClient, ObjectId } from 'mongodb';
import clientPromise from './mongodb';

export interface User {
  _id?: ObjectId;
  email: string;
  password: string;
  username: string;
  createdAt: Date;
}

export interface Document {
  _id?: ObjectId;
  userId: ObjectId;
  tileCategory: 'VDI' | 'Printer' | 'Scanner';
  fileName: string;
  extractedText: string;
  uploadDate: Date;
}

export interface Incident {
  _id?: ObjectId;
  incidentId: string;
  userId: ObjectId;
  userName: string;
  storeName: string;
  location: string;
  category: string;
  subCategory: string;
  priority: number;
  urgency: number;
  impact: number;
  status: 'Open' | 'In Progress' | 'Resolved';
  linkedDocuments: ObjectId[];
  conversationHistory: {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
  }[];
  feedbackRating?: number;
  lastupdatedby?: 'Patch agent' | 'L2 Team';
  createdAt: Date;
  updatedAt?: Date;
}

export interface Feedback {
  _id?: ObjectId;
  incidentId: ObjectId;
  rating: number;
  submittedAt: Date;
}

export async function getDatabase() {
  const client = await clientPromise;
  return client.db('patch');
}

export async function getUsersCollection() {
  const db = await getDatabase();
  return db.collection<User>('Users');
}

export async function getDocumentsCollection() {
  const db = await getDatabase();
  return db.collection<Document>('Documents');
}

export async function getIncidentsCollection() {
  const db = await getDatabase();
  return db.collection<Incident>('Incidents');
}

export async function getFeedbackCollection() {
  const db = await getDatabase();
  return db.collection<Feedback>('Feedback');
}
