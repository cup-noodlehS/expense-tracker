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
    <div className="pb-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">My Trips</h1>
          <p className="text-sm text-gray-600 mt-1">
            {trips.length} {trips.length === 1 ? 'trip' : 'trips'}
          </p>
        </div>
        {user?.isAdmin && (
          <Link href="/trips/new">
            <Button className="w-full sm:w-auto">+ Create New Trip</Button>
          </Link>
        )}
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {trips.length === 0 ? (
        <Card className="text-center py-12">
          <span className="text-5xl mb-4 block">🗺️</span>
          <p className="text-gray-600 text-lg mb-2">No trips yet</p>
          <p className="text-gray-500 text-sm mb-6">
            {user?.isAdmin
              ? 'Create your first trip to start tracking expenses'
              : 'Ask an admin to add you to a trip'}
          </p>
          {user?.isAdmin && (
            <Link href="/trips/new">
              <Button>Create Your First Trip</Button>
            </Link>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {trips.map((trip) => (
            <Link key={trip._id} href={`/trips/${trip._id}`}>
              <Card className="hover:shadow-lg hover:border-blue-300 transition-all cursor-pointer h-full">
                <div className="flex items-start gap-3 mb-3">
                  <span className="text-2xl">✈️</span>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1 truncate">
                      {trip.name}
                    </h3>
                    {trip.description && (
                      <p className="text-gray-600 text-sm line-clamp-2">
                        {trip.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {trip.members.slice(0, 3).map((member) => (
                    <span
                      key={member.userId}
                      className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-blue-100 text-blue-800"
                    >
                      {member.username}
                    </span>
                  ))}
                  {trip.members.length > 3 && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600">
                      +{trip.members.length - 3} more
                    </span>
                  )}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
