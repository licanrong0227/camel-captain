/**
 * @name AI铺货
 */

import React, { useEffect, useMemo, useRef } from 'react';
import { AnnotationViewer } from '@axhub/annotation';
import type {
  AnnotationDirectoryRouteNode,
  AnnotationSourceDocument,
  AnnotationViewerOptions,
} from '@axhub/annotation';
import './style.css';
import './style-page.css';
import { defineHashPageRoute, useHashPage } from '../../common/useHashPage';
import { TopBar } from './components/TopBar';
import { AiDistributionPage } from './pages/ai-distribution';
import annotationSourceDocument from './annotation-source.json';

const ROUTE = defineHashPageRoute([{ id: 'overview', title: 'AI铺货', group: '铺货' }], {
  defaultPageId: 'overview',
});

export default function AiDistributionPrototype() {
  const { page, setPage } = useHashPage(ROUTE);
  const shellRef = useRef<HTMLDivElement>(null);

  const options = useMemo<AnnotationViewerOptions>(
    () => ({
      showToolbar: true,
      toolbarEdge: 'right',
      emptyWhenNoData: true,
      currentPageId: page,
      onDirectoryRoute: (node: AnnotationDirectoryRouteNode) => {
        if (typeof node.route === 'string') setPage(node.route);
      },
    }),
    [page, setPage],
  );

  useEffect(() => {
    if (!ROUTE.pages.some((item) => item.id === page)) setPage('overview');
  }, [page, setPage]);

  useEffect(() => {
    shellRef.current?.scrollTo({ top: 0 });
  }, [page]);

  return (
    <div className="hd-page">
      <TopBar active={page === 'overview'} onOpen={() => setPage('overview')} />
      <div className="hd-shell" ref={shellRef}>
        <AiDistributionPage />
      </div>
      <AnnotationViewer
        source={annotationSourceDocument as unknown as AnnotationSourceDocument}
        options={options}
      />
    </div>
  );
}
