'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/Card';

interface Trip {
  _id: string;
  name: string;
  members?: { userId: string; username: string }[];
}

interface Balance {
  tripId: string;
  tripName: string;
  userId: string;
  username: string;
  amount: number; // positive = they owe you, negative = you owe them
}

export default function BalancesPage() {
  const [balances, setBalances] = useState<Balance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchBalances() {
      try {
        // Fetch all trips
        const tripsRes = await fetch('/api/trips');
        const tripsData = await tripsRes.json();

        if (!tripsData.success) {
          setError('Failed to load trips');
          return;
        }

        const trips: Trip[] = tripsData.data.trips;
        const allBalances: Balance[] = [];

        // Get current user
        const sessionRes = await fetch('/api/auth/session');
        const sessionData = await sessionRes.json();
        const currentUserId = sessionData.data?.user?.id;

        if (!currentUserId) {
          setError('Not authenticated');
          return;
        }

        // Fetch balances for each trip
        for (const trip of trips) {
          const balancesRes = await fetch(`/api/trips/${trip._id}/balances`);
          const balancesData = await balancesRes.json();

          if (balancesData.success) {
            const tripBalances = balancesData.data.balances;
            const userBalance = tripBalances[currentUserId];

            if (userBalance) {
              // Calculate net balance with each other user
              Object.entries(tripBalances).forEach(([userId, balance]: [string, any]) => {
                if (userId !== currentUserId) {
                  const net = balance.net;
                  if (Math.abs(net) > 0.01) {
                    // Find username from trip members
                    const member = trips
                      .find((t) => t._id === trip._id)
                      ?.members?.find((m: any) => m.userId === userId);

                    if (member) {
                      allBalances.push({
                        tripId: trip._id,
                        tripName: trip.name,
                        userId,
                        username: member.username,
                        amount: -net, // Invert because we want it from current user's perspective
                      });
                    }
                  }
                }
              });
            }
          }
        }

        setBalances(allBalances);
      } catch (err) {
        setError('Failed to load balances');
      } finally {
        setIsLoading(false);
      }
    }

    fetchBalances();
  }, []);

  if (isLoading) {
    return <div className="text-center py-12">Loading balances...</div>;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  // Aggregate balances by person across all trips
  const aggregated = balances.reduce((acc, balance) => {
    if (!acc[balance.userId]) {
      acc[balance.userId] = {
        username: balance.username,
        total: 0,
        trips: [] as { tripId: string; tripName: string; amount: number }[],
      };
    }
    acc[balance.userId].total += balance.amount;
    acc[balance.userId].trips.push({
      tripId: balance.tripId,
      tripName: balance.tripName,
      amount: balance.amount,
    });
    return acc;
  }, {} as Record<string, { username: string; total: number; trips: { tripId: string; tripName: string; amount: number }[] }>);

  const youOwe = Object.entries(aggregated)
    .filter(([_, data]) => data.total < 0)
    .sort((a, b) => a[1].total - b[1].total);

  const owesYou = Object.entries(aggregated)
    .filter(([_, data]) => data.total > 0)
    .sort((a, b) => b[1].total - a[1].total);

  const totalYouOwe = youOwe.reduce((sum, [_, data]) => sum + Math.abs(data.total), 0);
  const totalOwedToYou = owesYou.reduce((sum, [_, data]) => sum + data.total, 0);
  const netBalance = totalOwedToYou - totalYouOwe;

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Overall Balances</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <Card className="bg-red-50">
          <p className="text-sm text-gray-600">Total You Owe</p>
          <p className="text-2xl font-bold text-red-600">
            {totalYouOwe.toFixed(2)}
          </p>
        </Card>
        <Card className="bg-green-50">
          <p className="text-sm text-gray-600">Total Owed to You</p>
          <p className="text-2xl font-bold text-green-600">
            {totalOwedToYou.toFixed(2)}
          </p>
        </Card>
        <Card className={netBalance >= 0 ? 'bg-green-50' : 'bg-red-50'}>
          <p className="text-sm text-gray-600">Net Balance</p>
          <p className={`text-2xl font-bold ${netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {Math.abs(netBalance).toFixed(2)}
          </p>
          <p className="text-xs text-gray-600 mt-1">
            {netBalance >= 0 ? 'in your favor' : 'you owe'}
          </p>
        </Card>
      </div>

      {balances.length === 0 ? (
        <Card>
          <p className="text-center text-gray-600 py-8">
            You don&apos;t have any outstanding balances. All settled up!
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* You Owe Section */}
          {youOwe.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">
                You Owe
              </h2>
              <div className="space-y-3">
                {youOwe.map(([userId, data]) => (
                  <Card key={userId}>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 text-lg">
                          {data.username}
                        </h3>
                        <div className="mt-2 space-y-1">
                          {data.trips.map((trip) => (
                            <p key={trip.tripId} className="text-sm text-gray-600">
                              {trip.tripName}: {Math.abs(trip.amount).toFixed(2)}
                            </p>
                          ))}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-red-600">
                          {Math.abs(data.total).toFixed(2)}
                        </p>
                        <p className="text-sm text-gray-600">
                          across {data.trips.length} trip{data.trips.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Owes You Section */}
          {owesYou.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">
                Owes You
              </h2>
              <div className="space-y-3">
                {owesYou.map(([userId, data]) => (
                  <Card key={userId}>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 text-lg">
                          {data.username}
                        </h3>
                        <div className="mt-2 space-y-1">
                          {data.trips.map((trip) => (
                            <p key={trip.tripId} className="text-sm text-gray-600">
                              {trip.tripName}: {trip.amount.toFixed(2)}
                            </p>
                          ))}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-green-600">
                          {data.total.toFixed(2)}
                        </p>
                        <p className="text-sm text-gray-600">
                          across {data.trips.length} trip{data.trips.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
