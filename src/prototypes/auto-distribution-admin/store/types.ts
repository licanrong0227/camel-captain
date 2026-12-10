export type ReviewStatus = 'pending' | 'approved' | 'rejected';
export type MemberType = '金牌会员' | '铜牌会员' | '免费会员';

export interface RegisteredTenant {
    id: string;
    username: string;
    nickname: string;
    phone: string;
    userType: '租户' | '代理商';
    memberType: MemberType;
    shopCount: number;
    shopLimit: number;
    authorizedShops: number;
    computeBalance: number;
    computeTotal: number;
}

export interface DistTenant {
    id: string;
    tenantId: string;
    status: ReviewStatus;
    enabled: boolean;
    remark: string;
    createdAt: string;
    approvedAt?: string;
    pendingReviewId?: string;
}

export type ApproverStatus = 'pending' | 'approved' | 'rejected' | 'waiting';

export interface Approver {
    name: string;
    status: ApproverStatus;
    reviewedAt?: string;
    remark?: string;
}

export interface ReviewRequest {
    id: string;
    recordId: string;
    tenantId: string;
    status: ReviewStatus;
    applicant: string;
    submittedAt: string;
    remark: string;
    approvers: Approver[];
    reviewer?: string;
    reviewedAt?: string;
    reviewRemark?: string;
}

export type ActivityResult = 'pending' | 'approved' | 'rejected' | 'withdrawn';

export interface Activity {
    id: string;
    recordId: string;
    tenantId: string;
    time: string;
    actor: string;
    action: string;
    summary: string[];
    result?: ActivityResult;
    remark?: string;
}

export type CollectionStatus =
    | 'pending'
    | 'queued'
    | 'collecting'
    | 'collected'
    | 'failed';

export type FissionStatus = 'none' | 'queuing' | 'fissioning' | 'fissioned';
export type FissionResult = 'success' | 'partial' | 'failed';

export interface ProductBatch {
    id: string;
    name: string;
    remark: string;
    createdBy: string;
    createdAt: string;
}

export interface CollectionItem {
    id: string;
    batchId: string;
    link: string;
    status: CollectionStatus;
    fissionStatus?: FissionStatus;
    title?: string;
    productId?: string;
    category?: string;
    price?: number;
    imageHue?: number;
    collectedAt?: string;
    firstCollectedAt?: string;
    collectTick?: number;
    queueTick?: number;
    collectVersion?: number;
    failReason?: string;
    fissionTarget?: number;
    fissionDone?: number;
    fissionRequestCancel?: boolean;
    fissionNextTick?: number;
}

export interface FissionItem {
    id: string;
    batchId: string;
    parentId: string;
    title: string;
    productId: string;
    category: string;
    price: number;
    imageHue: number;
    createdAt: string;
    fissionResult?: FissionResult;
    processing?: boolean;
    queued?: boolean;
    retrying?: boolean;
    finishTick?: number;
    published: boolean;
    storeName?: string;
    publishedAt?: string;
    publisherId?: string;
    publisherName?: string;
    publishing?: boolean;
    publishingAt?: string;
    publishFailed?: boolean;
    publishFailReason?: string;
    publishFailedAt?: string;
    onlineUrl?: string;
}

export interface ToastState {
    id: number;
    text: string;
}

export interface FissionConfig {
    count: number;
    autoOnComplete: boolean;
    autoOnLowWaterline: boolean;
    autoTitle: boolean;
    keyword: {
        enabled: boolean;
        count: number;
    };
    shortDesc: {
        enabled: boolean;
        source: 'ai' | 'generic';
        count: number;
        mode: 'replace' | 'append';
    };
    detailDesc: {
        autoDeleteTemplate: boolean;
        autoDeleteImages: boolean;
        autoDeleteSizeImages: boolean;
    };
    price: {
        enabled: boolean;
    };
    image: {
        promo: {
            enabled: boolean;
            mode: 'random' | 'auto';
        };
        main: {
            enabled: boolean;
            scope: 'all' | 'first';
            features: string[];
            shuffleOrder?: boolean;
            skuCollage?: boolean;
            skuCollageCategory?: string[][];
        };
        sku: {
            enabled: boolean;
            features: string[];
        };
        detail: {
            enabled: boolean;
            features: string[];
        };
    };
    video: {
        enabled: boolean;
    };
}

export interface CyclicListingConfig {
    titleEnabled: boolean;
    imageEnabled: boolean;
    imageScope: 'all' | 'first';
    imageFeatures: string[];
    shuffleOrder?: boolean;
    skuCollage?: boolean;
    skuCollageCategory?: string[][];
}

export interface DistState {
    seq: number;
    tenants: RegisteredTenant[];
    records: DistTenant[];
    reviews: ReviewRequest[];
    activities: Activity[];
    batches: ProductBatch[];
    collectionItems: CollectionItem[];
    fissionItems: FissionItem[];
    activeBatchId: string | null;
    autoCollect: boolean;
    waterline: number;
    listingLimit: number;
    fissionConfig: FissionConfig;
    cyclicListing: CyclicListingConfig;
    tick: number;
    toast: ToastState | null;
}
