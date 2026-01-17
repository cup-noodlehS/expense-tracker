'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface Trip {
  _id: string;
  name: string;
  description?: string;
  members: { userId: string; username: string }[];
}

interface Expense {
  _id: string;
  description: string;
  amount: number;
  currency: string;
  paidBy: { userId: string; username: string };
  splitBetween: { userId: string; username: string; share: number }[];
  date: string;
}

interface Settlement {
  _id: string;
  from: { userId: string; username: string };
  to: { userId: string; username: string };
  amount: number;
  note?: string;
  settledAt: string;
}

interface Balances {
  [userId: string]: {
    owes: number;
    isOwed: number;
    net: number;
  };
}

interface DetailedBalance {
  from: string;
  fromUsername: string;
  to: string;
  toUsername: string;
  amount: number;
}

export default function TripDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [balances, setBalances] = useState<Balances>({});
  const [detailedBalances, setDetailedBalances] = useState<{ [key: string]: DetailedBalance }>({});
  const [currentUser, setCurrentUser] = useState<{ id: string; username: string; isAdmin: boolean } | null>(null);
  const [activeTab, setActiveTab] = useState<'expenses' | 'settlements' | 'balances'>('expenses');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Edit Trip Form (Admin Only)
  const [isEditMode, setIsEditMode] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
  });

  // Delete Confirmation (Admin Only)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Add Expense Form
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    description: '',
    amount: '',
    selectedMembers: [] as string[],
  });

  // Add Settlement Form
  const [showSettlementForm, setShowSettlementForm] = useState(false);
  const [settlementForm, setSettlementForm] = useState({
    toUserId: '',
    amount: '',
    note: '',
  });

  useEffect(() => {
    async function fetchData() {
      try {
        // Get current user
        const sessionRes = await fetch('/api/auth/session');
        const sessionData = await sessionRes.json();
        if (sessionData.success && sessionData.data?.user) {
          setCurrentUser(sessionData.data.user);
        }

        // Fetch trip details
        const tripRes = await fetch(`/api/trips/${resolvedParams.id}`);
        const tripData = await tripRes.json();
        if (tripData.success) {
          setTrip(tripData.data.trip);
        } else {
          setError(tripData.error);
          return;
        }

        // Fetch expenses
        const expensesRes = await fetch(`/api/trips/${resolvedParams.id}/expenses`);
        const expensesData = await expensesRes.json();
        if (expensesData.success) {
          setExpenses(expensesData.data.expenses);
        }

        // Fetch settlements
        const settlementsRes = await fetch(`/api/trips/${resolvedParams.id}/settlements`);
        const settlementsData = await settlementsRes.json();
        if (settlementsData.success) {
          setSettlements(settlementsData.data.settlements);
        }

        // Fetch balances
        const balancesRes = await fetch(`/api/trips/${resolvedParams.id}/balances`);
        const balancesData = await balancesRes.json();
        if (balancesData.success) {
          setBalances(balancesData.data.balances);
          setDetailedBalances(balancesData.data.detailedBalances || {});
        }
      } catch (err) {
        setError('Failed to load trip data');
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, [resolvedParams.id]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(`/api/trips/${resolvedParams.id}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: expenseForm.description,
          amount: parseFloat(expenseForm.amount),
          splitWithUserIds: expenseForm.selectedMembers,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setExpenses([data.data.expense, ...expenses]);
        setExpenseForm({ description: '', amount: '', selectedMembers: [] });
        setShowExpenseForm(false);
        // Refresh balances
        const balancesRes = await fetch(`/api/trips/${resolvedParams.id}/balances`);
        const balancesData = await balancesRes.json();
        if (balancesData.success) {
          setBalances(balancesData.data.balances);
          setDetailedBalances(balancesData.data.detailedBalances || {});
        }
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert('Failed to add expense');
    }
  };

  const handleAddSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(`/api/trips/${resolvedParams.id}/settlements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toUserId: settlementForm.toUserId,
          amount: parseFloat(settlementForm.amount),
          note: settlementForm.note,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setSettlements([data.data.settlement, ...settlements]);
        setSettlementForm({ toUserId: '', amount: '', note: '' });
        setShowSettlementForm(false);
        // Refresh balances
        const balancesRes = await fetch(`/api/trips/${resolvedParams.id}/balances`);
        const balancesData = await balancesRes.json();
        if (balancesData.success) {
          setBalances(balancesData.data.balances);
          setDetailedBalances(balancesData.data.detailedBalances || {});
        }
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert('Failed to add settlement');
    }
  };

  const toggleMember = (userId: string) => {
    setExpenseForm((prev) => ({
      ...prev,
      selectedMembers: prev.selectedMembers.includes(userId)
        ? prev.selectedMembers.filter((id) => id !== userId)
        : [...prev.selectedMembers, userId],
    }));
  };

  const handleEditTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(`/api/trips/${resolvedParams.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editForm.name,
          description: editForm.description,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setTrip({
          ...trip!,
          name: editForm.name,
          description: editForm.description,
        });
        setIsEditMode(false);
        alert('Trip updated successfully!');
      } else {
        alert(data.error || 'Failed to update trip');
      }
    } catch (err) {
      alert('Failed to update trip');
    }
  };

  const handleDeleteTrip = async () => {
    try {
      const response = await fetch(`/api/trips/${resolvedParams.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();
      if (data.success) {
        alert('Trip deleted successfully!');
        router.push('/');
      } else {
        alert(data.error || 'Failed to delete trip');
      }
    } catch (err) {
      alert('Failed to delete trip');
    }
  };

  const startEdit = () => {
    setEditForm({
      name: trip?.name || '',
      description: trip?.description || '',
    });
    setIsEditMode(true);
  };

  if (isLoading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  if (error || !trip) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">{error || 'Trip not found'}</p>
        <Button onClick={() => router.push('/')}>Back to Trips</Button>
      </div>
    );
  }

  // Calculate user's balance summary
  const userBalance = currentUser ? balances[currentUser.id] : null;
  const userOwes = userBalance?.owes || 0;
  const userIsOwed = userBalance?.isOwed || 0;
  const userNet = userBalance?.net || 0;

  return (
    <div>
      <div className="mb-6">
        <Button variant="secondary" onClick={() => router.push('/')}>
          ← Back to Trips
        </Button>
      </div>

      <Card className="mb-6">
        {!isEditMode ? (
          <>
            <div className="flex justify-between items-start mb-2">
              <h1 className="text-3xl font-bold text-gray-900">{trip.name}</h1>
              {currentUser?.isAdmin && (
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={startEdit}>
                    Edit
                  </Button>
                  <Button variant="secondary" onClick={() => setShowDeleteConfirm(true)}>
                    Delete
                  </Button>
                </div>
              )}
            </div>
            {trip.description && (
              <p className="text-gray-600 mb-4">{trip.description}</p>
            )}
            <div className="flex items-center text-sm text-gray-500">
              <span className="font-medium">Members:</span>
              <span className="ml-2">
                {trip.members.map((m) => m.username).join(', ')}
              </span>
            </div>
          </>
        ) : (
          <form onSubmit={handleEditTrip} className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Edit Trip</h2>
            <Input
              label="Trip Name"
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              required
              placeholder="Trip name"
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description (optional)
              </label>
              <textarea
                value={editForm.description}
                onChange={(e) =>
                  setEditForm({ ...editForm, description: e.target.value })
                }
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Trip description"
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit">Save Changes</Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsEditMode(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="max-w-md mx-4">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Delete Trip?</h2>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete "{trip.name}"? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <Button
                onClick={handleDeleteTrip}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete
              </Button>
              <Button
                variant="secondary"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Balance Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card className="bg-red-50">
          <p className="text-sm text-gray-600">You Owe</p>
          <p className="text-2xl font-bold text-red-600">
            ${userOwes.toFixed(2)}
          </p>
        </Card>
        <Card className="bg-green-50">
          <p className="text-sm text-gray-600">You Are Owed</p>
          <p className="text-2xl font-bold text-green-600">
            ${userIsOwed.toFixed(2)}
          </p>
        </Card>
        <Card className={userNet >= 0 ? 'bg-green-50' : 'bg-red-50'}>
          <p className="text-sm text-gray-600">Net Balance</p>
          <p className={`text-2xl font-bold ${userNet >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            ${Math.abs(userNet).toFixed(2)} {userNet >= 0 ? 'owed to you' : 'you owe'}
          </p>
        </Card>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex space-x-8">
          {['expenses', 'settlements', 'balances'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as typeof activeTab)}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </nav>
      </div>

      {/* Expenses Tab */}
      {activeTab === 'expenses' && (
        <div>
          <div className="mb-4">
            <Button onClick={() => setShowExpenseForm(!showExpenseForm)}>
              {showExpenseForm ? 'Cancel' : 'Add Expense'}
            </Button>
          </div>

          {showExpenseForm && (
            <Card className="mb-6">
              <form onSubmit={handleAddExpense} className="space-y-4">
                <Input
                  label="Description"
                  value={expenseForm.description}
                  onChange={(e) =>
                    setExpenseForm({ ...expenseForm, description: e.target.value })
                  }
                  required
                  placeholder="Dinner, hotel, etc."
                />
                <Input
                  label="Amount"
                  type="number"
                  step="0.01"
                  value={expenseForm.amount}
                  onChange={(e) =>
                    setExpenseForm({ ...expenseForm, amount: e.target.value })
                  }
                  required
                  placeholder="0.00"
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Split with (select members)
                  </label>
                  <div className="mb-2">
                    <button
                      type="button"
                      onClick={() => {
                        const otherMembers = trip.members
                          .filter((m) => m.userId !== currentUser?.id)
                          .map((m) => m.userId);
                        setExpenseForm({
                          ...expenseForm,
                          selectedMembers: otherMembers,
                        });
                      }}
                      className="text-sm text-blue-600 hover:text-blue-800 underline"
                    >
                      Select All
                    </button>
                  </div>
                  <div className="space-y-2">
                    {trip.members
                      .filter((member) => member.userId !== currentUser?.id)
                      .map((member) => (
                        <label key={member.userId} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={expenseForm.selectedMembers.includes(member.userId)}
                            onChange={() => toggleMember(member.userId)}
                            className="mr-2"
                          />
                          <span className="text-gray-900">{member.username}</span>
                        </label>
                      ))}
                  </div>
                  {expenseForm.selectedMembers.length > 0 && expenseForm.amount && (
                    <p className="mt-2 text-sm text-gray-600">
                      Each person pays: $
                      {(parseFloat(expenseForm.amount) / expenseForm.selectedMembers.length).toFixed(2)}
                    </p>
                  )}
                </div>
                <Button type="submit">Add Expense</Button>
              </form>
            </Card>
          )}

          <div className="space-y-3">
            {expenses.length === 0 ? (
              <Card>
                <p className="text-center text-gray-600">No expenses yet</p>
              </Card>
            ) : (
              expenses.map((expense) => (
                <Card key={expense._id}>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-gray-900">{expense.description}</h3>
                      <p className="text-sm text-gray-600">
                        Paid by {expense.paidBy.username} on{' '}
                        {new Date(expense.date).toLocaleDateString()}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Split between: {expense.splitBetween.map((s) => s.username).join(', ')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">
                        ${expense.amount.toFixed(2)}
                      </p>
                      <p className="text-sm text-gray-600">
                        ${expense.splitBetween[0]?.share.toFixed(2)} each
                      </p>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {/* Settlements Tab */}
      {activeTab === 'settlements' && (
        <div>
          <div className="mb-4">
            <Button onClick={() => setShowSettlementForm(!showSettlementForm)}>
              {showSettlementForm ? 'Cancel' : 'Record Settlement'}
            </Button>
          </div>

          {showSettlementForm && (
            <Card className="mb-6">
              <form onSubmit={handleAddSettlement} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pay to
                  </label>
                  <select
                    value={settlementForm.toUserId}
                    onChange={(e) =>
                      setSettlementForm({ ...settlementForm, toUserId: e.target.value })
                    }
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select member</option>
                    {trip.members
                      .filter((m) => m.userId !== currentUser?.id)
                      .map((member) => (
                        <option key={member.userId} value={member.userId}>
                          {member.username}
                        </option>
                      ))}
                  </select>
                </div>
                <Input
                  label="Amount"
                  type="number"
                  step="0.01"
                  value={settlementForm.amount}
                  onChange={(e) =>
                    setSettlementForm({ ...settlementForm, amount: e.target.value })
                  }
                  required
                  placeholder="0.00"
                />
                <Input
                  label="Note (optional)"
                  value={settlementForm.note}
                  onChange={(e) =>
                    setSettlementForm({ ...settlementForm, note: e.target.value })
                  }
                  placeholder="Payment details"
                />
                <Button type="submit">Record Settlement</Button>
              </form>
            </Card>
          )}

          <div className="space-y-3">
            {settlements.length === 0 ? (
              <Card>
                <p className="text-center text-gray-600">No settlements yet</p>
              </Card>
            ) : (
              settlements.map((settlement) => (
                <Card key={settlement._id}>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {settlement.from.username} paid {settlement.to.username}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {new Date(settlement.settledAt).toLocaleDateString()}
                      </p>
                      {settlement.note && (
                        <p className="text-sm text-gray-500 mt-1">{settlement.note}</p>
                      )}
                    </div>
                    <p className="text-lg font-bold text-green-600">
                      ${settlement.amount.toFixed(2)}
                    </p>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {/* Balances Tab */}
      {activeTab === 'balances' && (
        <div className="space-y-3">
          {Object.entries(detailedBalances)
            .filter(([_, debt]) => Math.abs(debt.amount) > 0.01) // Only show non-zero balances
            .map(([key, debt]) => {
              // Determine who owes whom
              const fromOwesTo = debt.amount > 0;
              const owerId = fromOwesTo ? debt.from : debt.to;
              const owerUsername = fromOwesTo ? debt.fromUsername : debt.toUsername;
              const creditorId = fromOwesTo ? debt.to : debt.from;
              const creditorUsername = fromOwesTo ? debt.toUsername : debt.fromUsername;
              const amount = Math.abs(debt.amount);

              // Check if current user is involved
              const isCurrentUserOwer = currentUser?.id === owerId;
              const isCurrentUserCreditor = currentUser?.id === creditorId;

              return (
                <Card key={key}>
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {isCurrentUserOwer
                          ? `You owe ${creditorUsername}`
                          : isCurrentUserCreditor
                          ? `${owerUsername} owes you`
                          : `${owerUsername} owes ${creditorUsername}`}
                      </h3>
                      <p
                        className={`text-lg font-bold ${
                          isCurrentUserOwer
                            ? 'text-red-600'
                            : isCurrentUserCreditor
                            ? 'text-green-600'
                            : 'text-gray-700'
                        }`}
                      >
                        ${amount.toFixed(2)}
                      </p>
                    </div>
                    {isCurrentUserOwer && (
                      <Button
                        variant="primary"
                        onClick={() => {
                          setSettlementForm({
                            toUserId: creditorId,
                            amount: amount.toString(),
                            note: '',
                          });
                          setActiveTab('settlements');
                          setShowSettlementForm(true);
                        }}
                      >
                        Settle Up
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          {Object.values(detailedBalances).every((d) => Math.abs(d.amount) < 0.01) && (
            <Card>
              <p className="text-center text-gray-600">All settled up!</p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
