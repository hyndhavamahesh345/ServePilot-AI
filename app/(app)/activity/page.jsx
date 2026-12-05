'use client';

import { useEffect, useState } from 'react';
import { Bot } from 'lucide-react';
import { toast } from 'sonner';
import { useRestaurant } from '@/hooks/useRestaurant';
import { AgentActivityTimeline } from '@/components/shared/AgentActivityTimeline';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { getCached, fetchWithCache } from '@/lib/utils/clientCache';

export default function ActivityPage() {
  const { restaurant } = useRestaurant();
  const initialAct = getCached(restaurant?.id, 'activity');
  const [runs, setRuns] = useState(initialAct?.runs || []);
  const [restaurantName, setRestaurantName] = useState(
    initialAct?.restaurantName || restaurant?.name || ''
  );
  const [loading, setLoading] = useState(!initialAct);

  useEffect(() => {
    let active = true;
    const hit = getCached(restaurant?.id, 'activity');
    if (hit) {
      setRuns(hit.runs || []);
      setRestaurantName(hit.restaurantName || restaurant?.name || '');
      setLoading(false);
    } else {
      setLoading(true);
    }

    async function load() {
      try {
        const data = await fetchWithCache(restaurant?.id, 'activity', '/api/activity');
        if (active) {
          setRuns(data.runs || []);
          setRestaurantName(data.restaurantName || restaurant?.name || '');
        }
      } catch (err) {
        if (!hit) toast.error(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [restaurant?.id, restaurant?.name]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111318]">
          Agent activity
        </h1>
        <p className="text-sm text-[#575b66]">
          Chronological, traceable audit log of every tool execution and model call
        </p>
      </div>

      {loading ? (
        <LoadingSkeleton cards={0} rows={6} />
      ) : runs.length === 0 ? (
        <EmptyState
          icon={Bot}
          title="No agent activity yet"
          description="Upload an invoice or run the Low-Stock Agent to see traceable executions."
        />
      ) : (
        <AgentActivityTimeline runs={runs} restaurantName={restaurantName} />
      )}
    </div>
  );
}
