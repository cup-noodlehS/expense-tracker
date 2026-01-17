'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface Trip {
  _id: string;
  name: string;
  description?: string;
  members: { userId: string; username: string }[];
  createdAt: string;
}

interface User {
  id: string;
  username: string;
  isAdmin: boolean;
}

export default function DashboardPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch session to check if admin
        const sessionResponse = await fetch('/api/auth/session');
        const sessionData = await sessionResponse.json();
        if (sessionData.success && sessionData.data?.user) {
          setUser(sessionData.data.user);
        }

        // Fetch trips
        const tripsResponse = await fetch('/api/trips');
        const tripsData = await tripsResponse.json();

        if (tripsData.success) {
          setTrips(tripsData.data.trips);
        } else {
          setError(tripsData.error || 'Failed to load trips');
        }
      } catch (err) {
        setError('An error occurred while loading trips');
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, []);

  if (isLoading) {
    return <div className="text-center py-12">Loading trips...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">My Trips</h1>
        {user?.isAdmin && (
          <Link href="/trips/new">
            <Button>Create New Trip</Button>
          </Link>
        )}
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {trips.length === 0 ? (
        <Card>
          <div className="text-center py-12">
            <p className="text-gray-600 mb-4">You don&apos;t have any trips yet.</p>
            {user?.isAdmin ? (
              <Link href="/trips/new">
                <Button>Create Your First Trip</Button>
              </Link>
            ) : (
              <p className="text-sm text-gray-500">
                Ask an admin to add you to a trip.
              </p>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {trips.map((trip) => (
            <Link key={trip._id} href={`/trips/${trip._id}`}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {trip.name}
                </h3>
                {trip.description && (
                  <p className="text-gray-600 text-sm mb-3">
                    {trip.description}
                  </p>
                )}
                <div className="flex items-center text-sm text-gray-500">
                  <svg
                    className="w-4 h-4 mr-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                  {trip.members.length} member{trip.members.length !== 1 ? 's' : ''}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
