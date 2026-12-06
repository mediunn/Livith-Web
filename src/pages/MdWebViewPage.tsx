import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { getPublicConcert } from "../entities/concert/api/getPublicConcert";
import { openMdTicket, requestMdReady } from "../shared/lib/webview/mdBridge";
import { MdGrid } from "../widgets/MdList";

const queries = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});

function usePublicConcert<Section extends Parameters<typeof getPublicConcert>[1]>(
  concertId: number,
  section: Section,
) {
  return useQuery({
    queryKey: ["appConcert", concertId, section],
    queryFn: ({ signal }) => getPublicConcert(concertId, section, signal),
  });
}

function Retry({
  retry,
  message = "공연 정보를 불러오지 못했어요.",
}: {
  retry: () => void;
  message?: string;
}) {
  return (
    <div role="alert" className="p-20">
      {message}{" "}
      <button type="button" onClick={retry}>
        다시 시도
      </button>
    </div>
  );
}

function MdDetails({ concertId }: { concertId: number }) {
  const concert = usePublicConcert(concertId, "");
  const mdListQuery = usePublicConcert(concertId, "mds");

  if (concert.isError || mdListQuery.isError) {
    return (
      <Retry
        message="MD 정보를 불러오지 못했어요."
        retry={() => {
          if (concert.isError) void concert.refetch();
          if (mdListQuery.isError) void mdListQuery.refetch();
        }}
      />
    );
  }
  if (!concert.data || !mdListQuery.data) {
    return (
      <p role="status" className="p-20">
        MD 정보를 불러오는 중이에요.
      </p>
    );
  }
  const { ticketUrl } = concert.data;
  return (
    <div className="mx-auto min-h-screen w-full max-w-md bg-grayScaleBlack100 pb-90">
      <MdGrid
        mdList={mdListQuery.data}
        ticketUrl={ticketUrl}
        onTicketClick={() => openMdTicket(ticketUrl)}
      />
    </div>
  );
}

export function MdWebViewPage({ concertId }: { concertId: number }) {
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    // This timeout applies only to the native handshake.
    const timeout = window.setTimeout(() => {
      active = false;
      setFailed(true);
    }, 3000);

    void requestMdReady(concertId)
      .then(
        () => {
          if (active) setReady(true);
        },
        () => {
          if (active) setFailed(true);
        },
      )
      .finally(() => window.clearTimeout(timeout));

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [concertId, attempt]);

  if (failed) {
    return (
      <Retry
        retry={() => {
          setFailed(false);
          setAttempt((count) => count + 1);
        }}
      />
    );
  }

  if (!ready) {
    return (
      <p role="status" className="p-20">
        앱과 연결하는 중이에요.
      </p>
    );
  }

  return (
    <QueryClientProvider client={queries}>
      <MdDetails concertId={concertId} />
    </QueryClientProvider>
  );
}
