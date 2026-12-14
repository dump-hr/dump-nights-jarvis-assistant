import { useAnalyzeJob, useCvs, useTailorCv } from '@/api';
import {
  CvPanel,
  CvViewer,
  JobPostingForm,
  MatchResult,
  PageHeader,
  TailoredCvList,
} from '@/components';
import type { AnalyzeJobRequestDto } from '@jarvis/dto';
import { useState } from 'react';
import styles from './CareerPage.module.scss';

export const CareerPage = () => {
  const [selectedCvId, setSelectedCvId] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);

  const baseCvs = useCvs('base');
  const analyze = useAnalyzeJob();
  const tailor = useTailorCv();

  const cvId =
    baseCvs.data?.find((cv) => cv.id === selectedCvId)?.id ??
    baseCvs.data?.[0]?.id;
  const match = analyze.data;

  const runAnalysis = (body: Omit<AnalyzeJobRequestDto, 'cvId'>) => {
    tailor.reset();
    analyze.mutate({ ...body, cvId });
  };

  const runTailor = () => {
    if (!match) return;
    tailor.mutate(
      { jobPath: match.job.path, cvId: match.cv.id },
      { onSuccess: (cv) => setViewingId(cv.id) },
    );
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Career"
        subtitle="Compare your CV with a job posting and get a version tailored to it."
      />

      <CvPanel
        selectedId={cvId ?? null}
        onSelect={setSelectedCvId}
        onView={setViewingId}
      />

      <JobPostingForm
        hasCv={!!cvId}
        analyzing={analyze.isPending}
        onAnalyze={runAnalysis}
      />

      {match && (
        <MatchResult
          match={match}
          tailoring={tailor.isPending}
          onTailor={runTailor}
        />
      )}

      {viewingId && (
        <CvViewer id={viewingId} onClose={() => setViewingId(null)} />
      )}

      <TailoredCvList activeId={viewingId} onOpen={setViewingId} />
    </div>
  );
};
