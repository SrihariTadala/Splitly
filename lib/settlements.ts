interface Friend {
  id: number;
  name: string;
}

export enum SplitType {
  EQUAL = "EQUAL",
  SHARE = "SHARE",
  ABSOLUTE = "ABSOLUTE",
}

interface ItemSplit {
  friendId: number;
  friend: Friend;
  splitType: SplitType;
  shareAmount?: number | null;
  absoluteAmount?: number | null;
}

interface Item {
  id: number;
  name: string;
  price: number;
  splits: ItemSplit[];
}

export interface Settlement {
  fromFriend: Friend;
  toPayerName: string;
  amount: number;
}

export function calculateSettlements(
  items: Item[],
  participants: Friend[],
  payerName: string
): Settlement[] {
  // Calculate how much each friend owes
  const friendDebts = new Map<number, number>();

  // Initialize all participants with 0 debt
  participants.forEach((friend) => {
    friendDebts.set(friend.id, 0);
  });

  // Calculate debts based on item splits
  items.forEach((item) => {
    if (item.splits.length > 0) {
      // Check if all splits are the same type
      const splitType = item.splits[0].splitType;

      if (splitType === SplitType.EQUAL) {
        // Equal split - divide price evenly
        const splitAmount = item.price / item.splits.length;
        item.splits.forEach((split) => {
          const currentDebt = friendDebts.get(split.friendId) || 0;
          friendDebts.set(split.friendId, currentDebt + splitAmount);
        });
      } else if (splitType === SplitType.SHARE) {
        // Share-based split - divide based on share amounts
        const totalShares = item.splits.reduce(
          (sum, split) => sum + (split.shareAmount || 0),
          0
        );
        if (totalShares > 0) {
          item.splits.forEach((split) => {
            const shareAmount = split.shareAmount || 0;
            const splitAmount = (item.price * shareAmount) / totalShares;
            const currentDebt = friendDebts.get(split.friendId) || 0;
            friendDebts.set(split.friendId, currentDebt + splitAmount);
          });
        }
      } else if (splitType === SplitType.ABSOLUTE) {
        // Absolute amount split - use exact amounts specified
        item.splits.forEach((split) => {
          const absoluteAmount = split.absoluteAmount || 0;
          const currentDebt = friendDebts.get(split.friendId) || 0;
          friendDebts.set(split.friendId, currentDebt + absoluteAmount);
        });
      }
    }
  });

  // Convert to settlements array
  const settlements: Settlement[] = [];
  friendDebts.forEach((amount, friendId) => {
    if (amount > 0) {
      const friend = participants.find((f) => f.id === friendId);
      // Don't add a settlement if the person owes themselves (payer)
      if (friend && friend.name !== payerName) {
        settlements.push({
          fromFriend: friend,
          toPayerName: payerName,
          amount: parseFloat(amount.toFixed(2)),
        });
      }
    }
  });

  // Sort by amount (highest first)
  settlements.sort((a, b) => b.amount - a.amount);

  return settlements;
}

export function calculateTotal(settlements: Settlement[]): number {
  return settlements.reduce((sum, s) => sum + s.amount, 0);
}
