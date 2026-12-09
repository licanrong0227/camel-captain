import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Play, X } from 'lucide-react';
import type { PoolGoods } from '../data/pool';
import { buildPoolDetail } from '../data/poolDetail';
import { Tooltip } from './Tooltip';

const SECTIONS: { key: string; label: string }[] = [
  { key: 'basic', label: '基本信息' },
  { key: 'attributes', label: '产品属性' },
  { key: 'keywords', label: '关键词' },
  { key: 'short', label: '短描述' },
  { key: 'videos', label: '视频' },
  { key: 'mainImages', label: '主图' },
  { key: 'price', label: '起订与阶梯价' },
  { key: 'specs', label: '规格' },
  { key: 'skus', label: 'SKU' },
  { key: 'sizeChart', label: '尺码标' },
  { key: 'description', label: '图文详情' },
];

function hueBg(hue: number, light = 88, dark = 78) {
  return `linear-gradient(135deg, hsl(${hue} 46% ${light}%), hsl(${(hue + 28) % 360} 44% ${dark}%))`;
}

// 演示折扣率 85%：刊登价格 = 认领价格（裂变价格）÷ 折扣率
const PUBLISH_DISCOUNT_RATE = 0.85;
const publishPriceOf = (price: number) => Number((price / PUBLISH_DISCOUNT_RATE).toFixed(2));

export function PoolGoodsDetailDialog({
  goods,
  mode = 'pool',
  published = true,
  claimedTag,
  onClose,
}: {
  goods: PoolGoods;
  mode?: 'pool' | 'claimed';
  published?: boolean;
  claimedTag?: string;
  onClose: () => void;
}) {
  const claimed = mode === 'claimed';
  const detail = useMemo(() => buildPoolDetail(goods), [goods]);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState('basic');
  const [previewImage, setPreviewImage] = useState<{ src?: string; hue?: number; label: string } | null>(null);
  const [previewVideo, setPreviewVideo] = useState<{ name: string; hue: number } | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (previewImage || previewVideo) {
        setPreviewImage(null);
        setPreviewVideo(null);
        return;
      }
      onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, previewImage, previewVideo]);

  const scrollToSection = (key: string) => {
    const box = scrollRef.current;
    if (!box) return;
    const target = box.querySelector<HTMLElement>(`[data-pd-section="${key}"]`);
    if (target) {
      const top = target.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 8;
      box.scrollTo({ top, behavior: 'smooth' });
      setActive(key);
    }
  };

  const onScroll = () => {
    const box = scrollRef.current;
    if (!box) return;
    let current = 'basic';
    SECTIONS.forEach((section) => {
      const el = box.querySelector<HTMLElement>(`[data-pd-section="${section.key}"]`);
      if (el && el.getBoundingClientRect().top - box.getBoundingClientRect().top <= 24) current = section.key;
    });
    setActive(current);
  };

  const counts: Record<string, number | undefined> = {
    attributes: detail.attributes.length,
    keywords: detail.keywords.length,
    videos: detail.videos.length,
    mainImages: detail.images.length,
    specs: detail.specs.length,
    skus: detail.skus.length,
  };

  return createPortal(
    <div className="hd-modal-mask dm-pool-detail-mask" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="hd-modal dm-dialog dm-pool-detail-dialog" role="dialog" aria-modal="true" aria-label="采集商品详情">
        <div className="dm-dialog-head">
          <div>
            <div className="dm-dialog-title">采集商品详情 · {goods.id}</div>
          </div>
          <button type="button" className="dm-dialog-close" aria-label="关闭" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="dm-pd-body">
          <div className="dm-pd-head">
            <img className="dm-pd-head-img" src={goods.image} alt={goods.title} />
            <div className="dm-pd-head-main">
              <div className="dm-pd-title">{goods.title}</div>
              <div className="dm-pd-code">{goods.id}</div>
              <div className="dm-pd-tag-row">
                <span className="dm-pd-tag is-success">已采集</span>
                <span className="dm-pd-tag">采集版本 v{detail.collectVersion}</span>
                <span className="dm-pd-tag is-info">敦煌网</span>
                <span className="dm-pd-tag">{claimed ? claimedTag || '已刊登' : `可认领 ${goods.available} 件`}</span>
              </div>
            </div>
          </div>

          <div className="dm-pd-tabs">
            {SECTIONS.map((section) => (
              <button
                key={section.key}
                type="button"
                className={`dm-pd-tab${active === section.key ? ' is-active' : ''}`}
                onClick={() => scrollToSection(section.key)}
              >
                {section.label}
                {counts[section.key] != null ? <span className="dm-pd-tab-count">{counts[section.key]}</span> : null}
              </button>
            ))}
          </div>

          <div className="dm-pd-scroll" ref={scrollRef} onScroll={onScroll}>
            <section className="dm-pd-info" data-pd-section="basic">
              {[
                ['主编码', goods.id],
                ['敦煌 Item Code', detail.itemCode],
                ['来源平台', detail.source],
                ['类目 ID', detail.categoryId],
                ['类目名称', goods.category],
                ['类目路径', detail.categoryPath, true],
                ['币种 / 语种', `${detail.currency} / ${detail.language}`],
                ['起订量', detail.moq],
                ['价格区间', `$${detail.priceRange} ${detail.currency}`],
                ['产品重量', detail.weight],
                ['包装尺寸', detail.packageSize],
                ['首次采集时间', detail.firstCollectedAt],
                ['最新采集时间', detail.latestCollectedAt],
                ['采集版本', `v${detail.collectVersion}（共采集 ${detail.collectVersion} 次）`],
                ['采集网址', detail.link, true, true],
                ['商品标题', goods.title, true],
              ].map(([label, value, wide, isLink]) => (
                <div className={`dm-pd-info-row${wide ? ' is-wide' : ''}`} key={label as string}>
                  <span>{label}</span>
                  {isLink ? (
                    <a className="dm-pd-link" href={value as string} target="_blank" rel="noreferrer">{value}</a>
                  ) : (
                    <strong>{value}</strong>
                  )}
                </div>
              ))}
            </section>

            <section className="dm-pd-card" data-pd-section="attributes">
              <div className="dm-pd-card-title">产品属性<span className="dm-pd-count">{detail.attributes.length}</span></div>
              <div className="dm-pd-attr-grid">
                {detail.attributes.map((attr) => (
                  <div className="dm-pd-attr" key={attr.name}>
                    <span>{attr.name}</span>
                    <strong>{attr.value}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="dm-pd-card" data-pd-section="keywords">
              <div className="dm-pd-card-title">关键词<span className="dm-pd-count">{detail.keywords.length}</span></div>
              <div className="dm-pd-tag-row">
                {detail.keywords.map((keyword) => <span className="dm-pd-tag is-info" key={keyword}>{keyword}</span>)}
              </div>
            </section>

            <section className="dm-pd-card" data-pd-section="short">
              <div className="dm-pd-card-title">短描述</div>
              <ul className="dm-pd-short">
                {detail.shortDescription.map((line) => <li key={line}>{line}</li>)}
              </ul>
            </section>

            <section className="dm-pd-card" data-pd-section="videos">
              <div className="dm-pd-card-title">视频<span className="dm-pd-count">{detail.videos.length}</span></div>
              <div className="dm-pd-video-grid">
                {detail.videos.map((video) => (
                  <div className="dm-pd-video" key={video.name}>
                    <button
                      type="button"
                      className="dm-pd-video-poster"
                      aria-label={`播放 ${video.name}`}
                      style={{ background: hueBg(video.hue, 78, 48) }}
                      onClick={() => setPreviewVideo(video)}
                    >
                      <span className="dm-pd-video-play"><Play size={18} fill="currentColor" /></span>
                    </button>
                    <div className="dm-pd-video-name" title={video.name}>{video.name}</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="dm-pd-card" data-pd-section="mainImages">
              <div className="dm-pd-card-title">主图<span className="dm-pd-count">{detail.images.length}</span></div>
              <div className="dm-pd-gallery">
                {detail.images.map((image, index) => (
                  <div className="dm-pd-gallery-item" key={`main-${index}`}>
                    <button
                      type="button"
                      className="dm-pd-thumb"
                      aria-label={`查看主图 ${index + 1}`}
                      onClick={() => setPreviewImage({ src: image.src, label: `主图 ${index + 1} · ${image.size}` })}
                    >
                      <img src={image.src} alt={`主图 ${index + 1}`} />
                    </button>
                    <span>主图 {index + 1}</span>
                    <span className="dm-pd-muted">{image.size}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="dm-pd-card" data-pd-section="price">
              <div className="dm-pd-card-title">起订量与阶梯价</div>
              <div className="dm-pd-tiers">
                {detail.priceTiers.map((tier) => (
                  <div className="dm-pd-tier" key={tier.qty}>
                    <span>{tier.qty}</span>
                    <strong>${tier.price}</strong>
                  </div>
                ))}
              </div>
              <div className="dm-pd-muted">起订量 {detail.moq}；币种 {detail.currency}</div>
            </section>

            <section className="dm-pd-card" data-pd-section="specs">
              <div className="dm-pd-card-title">规格<span className="dm-pd-count">{detail.specs.length}</span></div>
              {detail.specs.map((spec) => (
                <div className="dm-pd-spec-row" key={spec.name}>
                  <span className="dm-pd-spec-label">{spec.name}</span>
                  <div className="dm-pd-spec-values">
                    {spec.values.map((value) => (
                      <div className="dm-pd-spec-value" key={value.label}>
                        <button
                          type="button"
                          className="dm-pd-spec-thumb"
                          aria-label={`查看${spec.name} ${value.label}图片`}
                          onClick={() => {
                            if (value.hue == null) return;
                            setPreviewImage({ hue: value.hue, label: `${spec.name} ${value.label}` });
                          }}
                          style={{ background: value.hue == null ? '#f5f7fa' : hueBg(value.hue, 90, 82) }}
                        />
                        <span>{value.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>

            <section className="dm-pd-card" data-pd-section="skus">
              <div className="dm-pd-card-title">SKU<span className="dm-pd-count">{detail.skus.length}</span></div>
              <div className="hd-table-wrap">
                <table className="hd-table dm-pd-sku-table">
                  <thead>
                    <tr>
                      <th>图片</th>
                      <th>颜色</th>
                      <th>尺寸</th>
                      <th>SKU编码</th>
                      <th>库存</th>
                      <th>{claimed ? '认领价格' : '价格'}</th>
                      {claimed ? (
                        <th>
                          <span className="dm-pd-th-help">
                            刊登价格
                            <Tooltip content="刊登价格 = 认领价格 ÷ 折扣率">
                              <span className="hd-help">?</span>
                            </Tooltip>
                          </span>
                        </th>
                      ) : null}
                      <th>重量</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.skus.map((sku) => (
                      <tr key={sku.skuCode}>
                        <td>
                          <button
                            type="button"
                            className="dm-pd-spec-thumb"
                            aria-label="查看SKU图片"
                            style={{ background: hueBg(sku.hue, 90, 82) }}
                            onClick={() => setPreviewImage({ hue: sku.hue, label: `${sku.color} ${sku.size}` })}
                          />
                        </td>
                        <td>{sku.color}</td>
                        <td>{sku.size}</td>
                        <td>{sku.skuCode}</td>
                        <td>{sku.stock.toLocaleString()}</td>
                        <td>${sku.price}</td>
                        {claimed ? <td>{published ? `$${publishPriceOf(sku.price)}` : '-'}</td> : null}
                        <td>{sku.weight} KG</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="dm-pd-card" data-pd-section="sizeChart">
              <div className="dm-pd-card-title">尺码标</div>
              <div className="dm-pd-sizechart">
                <div className="dm-pd-sizechart-title">商品尺码表 · {detail.source}</div>
                <table>
                  <thead>
                    <tr>
                      {detail.sizeChart.columns.map((column) => <th key={column}>{column}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {detail.sizeChart.rows.map((row) => (
                      <tr key={row.label}>
                        <td>{row.label}</td>
                        {row.values.map((value, index) => <td key={index}>{value}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="dm-pd-card" data-pd-section="description">
              <div className="dm-pd-card-title">图文详情</div>
              <div className="dm-pd-rich">
                {detail.description.split('\n').map((line, index) => {
                  const match = line.match(/^【(.+?)】(.*)$/);
                  const image = detail.detailImages[index];
                  return (
                    <React.Fragment key={`p-${index}`}>
                      <div className="dm-pd-rich-paragraph">
                        {match ? (
                          <>
                            <div className="dm-pd-rich-heading">{match[1]}</div>
                            <div>{match[2]}</div>
                          </>
                        ) : line}
                      </div>
                      {image ? (
                        <button
                          type="button"
                          className="dm-pd-rich-image"
                          onClick={() => setPreviewImage({ src: image.src, label: `详情图 ${index + 1}` })}
                        >
                          <img src={image.src} alt={`详情图 ${index + 1}`} />
                        </button>
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </div>
            </section>
          </div>
        </div>

        <div className="dm-dialog-foot">
          <div className="dm-foot-actions">
            <button type="button" className="hd-btn is-default" onClick={onClose}>关闭</button>
          </div>
        </div>
      </div>

      {previewImage ? (
        <div className="dm-pd-lightbox" role="dialog" aria-modal="true" aria-label="图片预览" onClick={() => setPreviewImage(null)}>
          <button
            type="button"
            className="dm-pd-lightbox-close"
            aria-label="关闭"
            onClick={(event) => {
              event.stopPropagation();
              setPreviewImage(null);
            }}
          >
            ×
          </button>
          <div className="dm-pd-lightbox-body" onClick={(event) => event.stopPropagation()}>
            {previewImage.src ? (
              <img className="dm-pd-lightbox-img" src={previewImage.src} alt={previewImage.label} />
            ) : (
              <div className="dm-pd-lightbox-canvas" style={{ background: hueBg(previewImage.hue ?? 0, 92, 80) }} />
            )}
            <div className="dm-pd-lightbox-caption">{previewImage.label}</div>
          </div>
        </div>
      ) : null}

      {previewVideo ? (
        <div className="dm-pd-lightbox" role="dialog" aria-modal="true" aria-label="视频预览" onClick={() => setPreviewVideo(null)}>
          <button
            type="button"
            className="dm-pd-lightbox-close"
            aria-label="关闭"
            onClick={(event) => {
              event.stopPropagation();
              setPreviewVideo(null);
            }}
          >
            ×
          </button>
          <div className="dm-pd-lightbox-body" onClick={(event) => event.stopPropagation()}>
            <div className="dm-pd-video-viewer" style={{ background: hueBg(previewVideo.hue, 78, 48) }}>
              <span className="dm-pd-video-play is-large"><Play size={26} fill="currentColor" /></span>
            </div>
            <div className="dm-pd-lightbox-caption">{previewVideo.name}</div>
          </div>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
