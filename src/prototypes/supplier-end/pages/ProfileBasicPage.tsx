import React, { useState } from 'react';
import { Camera, Copy, Link2, RefreshCw } from 'lucide-react';
import { Modal, useToast } from '../components/ui';
import ComputeDetailDialog from '../../personal-center-page/ComputeDetailDialog';

interface ProfileState {
  account: string;
  nickname: string;
  mobile: string;
  email: string;
  avatarUrl: string;
  inviteLink: string;
}

const INITIAL_PROFILE: ProfileState = {
  account: '13588888888',
  nickname: '',
  mobile: '13588888888',
  email: '',
  avatarUrl: '',
  inviteLink: '',
};

const INVITE_CODE = 'GNCDMP';
const GENERATED_LINK = `https://test.kuachengjing.com/register?inviteCode=${INVITE_CODE}`;

function copyToClipboard(text: string, onDone: () => void, onFail: () => void) {
  navigator.clipboard
    .writeText(text)
    .then(onDone)
    .catch(() => {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        onDone();
      } catch {
        onFail();
      }
    });
}

export default function ProfileBasicPage() {
  const showToast = useToast();
  const [profile, setProfile] = useState<ProfileState>(INITIAL_PROFILE);
  const [tab, setTab] = useState<'basic' | 'password'>('basic');
  const [form, setForm] = useState({
    account: INITIAL_PROFILE.account,
    nickname: INITIAL_PROFILE.nickname,
    mobile: INITIAL_PROFILE.mobile,
    email: INITIAL_PROFILE.email,
  });
  const [errors, setErrors] = useState<{ account?: string; nickname?: string; mobile?: string; email?: string }>({});
  const [pwdForm, setPwdForm] = useState({ oldPwd: '', newPwd: '', confirmPwd: '' });
  const [pwdErrors, setPwdErrors] = useState<{ oldPwd?: string; newPwd?: string; confirmPwd?: string }>({});
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [avatarDraft, setAvatarDraft] = useState('');
  const [computeOpen, setComputeOpen] = useState(false);

  const handleSaveBasic = () => {
    const next: { account?: string; nickname?: string; mobile?: string; email?: string } = {};
    if (!form.account.trim()) next.account = '请输入用户名称';
    if (!form.mobile.trim()) next.mobile = '请输入手机号码';
    if (!form.email.trim()) next.email = '请输入邮箱';
    if (!next.email && form.email.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = '请输入正确的邮箱地址';
    }
    if (!next.mobile && form.mobile.trim()) {
      if (!/^1\d{10}$/.test(form.mobile.trim())) next.mobile = '请输入正确的手机号码';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setProfile((prev) => ({
      ...prev,
      account: form.account.trim(),
      nickname: form.nickname.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim(),
    }));
    showToast('保存成功');
  };

  const handleCloseBasic = () => {
    setForm({
      account: profile.account,
      nickname: profile.nickname,
      mobile: profile.mobile,
      email: profile.email,
    });
    setErrors({});
  };

  const handleSavePassword = () => {
    const next: { oldPwd?: string; newPwd?: string; confirmPwd?: string } = {};
    if (!pwdForm.oldPwd) next.oldPwd = '请输入原密码';
    if (!pwdForm.newPwd) next.newPwd = '请输入新密码';
    else if (pwdForm.newPwd.length < 6 || pwdForm.newPwd.length > 20) next.newPwd = '密码长度为 6-20 位';
    if (!pwdForm.confirmPwd) next.confirmPwd = '请再次输入新密码';
    else if (pwdForm.confirmPwd !== pwdForm.newPwd) next.confirmPwd = '两次输入的密码不一致';
    setPwdErrors(next);
    if (Object.keys(next).length > 0) return;
    setPwdForm({ oldPwd: '', newPwd: '', confirmPwd: '' });
    showToast('修改密码成功');
  };

  const handleClosePassword = () => {
    setPwdForm({ oldPwd: '', newPwd: '', confirmPwd: '' });
    setPwdErrors({});
  };

  const openAvatarDialog = () => {
    setAvatarDraft(profile.avatarUrl);
    setAvatarOpen(true);
  };

  const onPickAvatar = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      showToast('仅支持 jpg、png 格式的图片', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAvatarDraft(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAvatar = () => {
    if (!avatarDraft) {
      showToast('请选择头像图片', 'warning');
      return;
    }
    setProfile((prev) => ({ ...prev, avatarUrl: avatarDraft }));
    setAvatarOpen(false);
    showToast('头像修改成功');
  };

  const generateInviteLink = () => {
    setProfile((prev) => ({ ...prev, inviteLink: GENERATED_LINK }));
    copyToClipboard(GENERATED_LINK, () => showToast('推广链接已生成并复制'), () => showToast('推广链接已生成'));
  };

  return (
    <div className="se-basic-layout">
      <section className="se-card se-profile-card">
        <div className="se-profile-banner" />
        <div className="se-profile-body">
          <div className="se-profile-avatar-wrap">
            <div className="se-profile-avatar">
              {profile.avatarUrl ? (
                <img src={profile.avatarUrl} alt="头像" />
              ) : (
                <span>1</span>
              )}
            </div>
            <button type="button" className="se-profile-avatar-edit" onClick={openAvatarDialog}>
              <Camera size={12} strokeWidth={2} />
              修改头像
            </button>
          </div>
          <div className="se-profile-name-row">
            <span className="se-profile-name">{profile.nickname || '暂无昵称'}</span>
            <span className="se-role-badge">主账号</span>
          </div>
          <div className="se-profile-vip-pill">
            <span className="se-profile-vip-name">至尊会员</span>
            <span className="se-profile-vip-desc">到期日：2026-12-25 23:59:59</span>
            <span className="se-profile-vip-id">ID: LT10066</span>
          </div>

          <div className="se-invite-block">
            <div className="se-invite-code">
              <span className="se-invite-label">我的邀请码</span>
              <span className="se-invite-value">{INVITE_CODE}</span>
              <button
                type="button"
                className="se-invite-copy"
                aria-label="复制邀请码"
                onClick={() =>
                  copyToClipboard(INVITE_CODE, () => showToast('复制成功'), () => showToast('复制失败', 'error'))
                }
              >
                <Copy size={13} strokeWidth={1.8} />
              </button>
            </div>
            <button type="button" className="se-btn se-btn--primary se-btn--mini" onClick={generateInviteLink}>
              <Link2 size={12} strokeWidth={2} />
              生成推广链接
            </button>
          </div>
          {profile.inviteLink ? (
            <div className="se-invite-link-row">
              <input className="se-form-input" readOnly value={profile.inviteLink} />
              <button
                type="button"
                className="se-btn se-btn--mini"
                onClick={() =>
                  copyToClipboard(profile.inviteLink, () => showToast('复制成功'), () => showToast('复制失败', 'error'))
                }
              >
                复制
              </button>
            </div>
          ) : null}

          <div className="se-profile-info-grid">
            <div className="se-profile-info-item">
              <span className="se-profile-info-label">用户名称</span>
              <span className="se-profile-info-value">{profile.account || '-'}</span>
            </div>
            <div className="se-profile-info-item">
              <span className="se-profile-info-label">用户昵称</span>
              <span className="se-profile-info-value">{profile.nickname || '-'}</span>
            </div>
            <div className="se-profile-info-item">
              <span className="se-profile-info-label">手机号码</span>
              <span className="se-profile-info-value">{profile.mobile || '-'}</span>
            </div>
            <div className="se-profile-info-item">
              <span className="se-profile-info-label">用户邮箱</span>
              <span className="se-profile-info-value">{profile.email || '-'}</span>
            </div>
            <div className="se-profile-info-item">
              <span className="se-profile-info-label">所属部门</span>
              <span className="se-profile-info-value">暂无</span>
            </div>
            <div className="se-profile-info-item">
              <span className="se-profile-info-label">所属角色</span>
              <span className="se-profile-info-value">暂无</span>
            </div>
            <div className="se-profile-info-item se-profile-info-item--wide">
              <span className="se-profile-info-label">创建日期</span>
              <span className="se-profile-info-value">2026-12-21 16:49:03</span>
            </div>
            <div className="se-profile-info-item se-profile-info-item--wide">
              <span className="se-profile-info-label">算力余额</span>
              <span className="se-profile-info-value se-profile-info-value--strong">
                4721.5
                <button type="button" className="se-link-btn" onClick={() => setComputeOpen(true)}>
                  算力明细
                </button>
              </span>
            </div>
            <div className="se-profile-info-item se-profile-info-item--wide">
              <span className="se-profile-info-label">积分</span>
              <span className="se-profile-info-value">0</span>
            </div>
          </div>
        </div>
      </section>

      <section className="se-card se-basic-form-card">
        <div className="se-line-tabs">
          <button
            type="button"
            className={`se-line-tab ${tab === 'basic' ? 'is-active' : ''}`}
            onClick={() => setTab('basic')}
          >
            基本资料
          </button>
          <button
            type="button"
            className={`se-line-tab ${tab === 'password' ? 'is-active' : ''}`}
            onClick={() => setTab('password')}
          >
            修改密码
          </button>
        </div>

        {tab === 'basic' ? (
          <div className="se-basic-form">
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">用户名称</label>
              <div className="se-form-content">
                <input
                  className="se-form-input"
                  value={form.account}
                  placeholder="请输入用户名称"
                  onChange={(event) => {
                    setForm((prev) => ({ ...prev, account: event.target.value }));
                    if (errors.account) setErrors((prev) => ({ ...prev, account: undefined }));
                  }}
                />
                {errors.account ? <div className="se-form-error">{errors.account}</div> : null}
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label">用户昵称</label>
              <div className="se-form-content">
                <input
                  className="se-form-input"
                  value={form.nickname}
                  placeholder="请输入用户昵称"
                  onChange={(event) => setForm((prev) => ({ ...prev, nickname: event.target.value }))}
                />
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">手机号码</label>
              <div className="se-form-content">
                <input
                  className="se-form-input"
                  value={form.mobile}
                  placeholder="请输入手机号码"
                  maxLength={11}
                  onChange={(event) => {
                    setForm((prev) => ({ ...prev, mobile: event.target.value.replace(/[^\d]/g, '') }));
                    if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: undefined }));
                  }}
                />
                {errors.mobile ? <div className="se-form-error">{errors.mobile}</div> : null}
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">邮箱</label>
              <div className="se-form-content">
                <input
                  className="se-form-input"
                  value={form.email}
                  placeholder="请输入邮箱地址"
                  onChange={(event) => {
                    setForm((prev) => ({ ...prev, email: event.target.value }));
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                />
                {errors.email ? <div className="se-form-error">{errors.email}</div> : null}
              </div>
            </div>
            <div className="se-form-actions">
              <button type="button" className="se-btn se-btn--primary" onClick={handleSaveBasic}>
                保存
              </button>
              <button type="button" className="se-btn" onClick={handleCloseBasic}>
                关闭
              </button>
            </div>
          </div>
        ) : (
          <div className="se-basic-form">
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">原密码</label>
              <div className="se-form-content">
                <input
                  type="password"
                  className="se-form-input"
                  value={pwdForm.oldPwd}
                  placeholder="请输入原密码"
                  onChange={(event) => {
                    setPwdForm((prev) => ({ ...prev, oldPwd: event.target.value }));
                    if (pwdErrors.oldPwd) setPwdErrors((prev) => ({ ...prev, oldPwd: undefined }));
                  }}
                />
                {pwdErrors.oldPwd ? <div className="se-form-error">{pwdErrors.oldPwd}</div> : null}
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">新密码</label>
              <div className="se-form-content">
                <input
                  type="password"
                  className="se-form-input"
                  value={pwdForm.newPwd}
                  placeholder="请输入新密码"
                  onChange={(event) => {
                    setPwdForm((prev) => ({ ...prev, newPwd: event.target.value }));
                    if (pwdErrors.newPwd) setPwdErrors((prev) => ({ ...prev, newPwd: undefined }));
                  }}
                />
                {pwdErrors.newPwd ? <div className="se-form-error">{pwdErrors.newPwd}</div> : null}
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">确认密码</label>
              <div className="se-form-content">
                <input
                  type="password"
                  className="se-form-input"
                  value={pwdForm.confirmPwd}
                  placeholder="请再次输入新密码"
                  onChange={(event) => {
                    setPwdForm((prev) => ({ ...prev, confirmPwd: event.target.value }));
                    if (pwdErrors.confirmPwd) setPwdErrors((prev) => ({ ...prev, confirmPwd: undefined }));
                  }}
                />
                {pwdErrors.confirmPwd ? <div className="se-form-error">{pwdErrors.confirmPwd}</div> : null}
              </div>
            </div>
            <div className="se-form-actions">
              <button type="button" className="se-btn se-btn--primary" onClick={handleSavePassword}>
                保存
              </button>
              <button type="button" className="se-btn" onClick={handleClosePassword}>
                关闭
              </button>
            </div>
          </div>
        )}
      </section>

      {avatarOpen ? (
        <Modal
          title="修改头像"
          width={420}
          onClose={() => setAvatarOpen(false)}
          footer={
            <>
              <button type="button" className="se-btn" onClick={() => setAvatarOpen(false)}>
                取消
              </button>
              <button type="button" className="se-btn se-btn--primary" onClick={handleSaveAvatar}>
                保存
              </button>
            </>
          }
        >
          <div className="se-avatar-dialog">
            <div className="se-profile-avatar se-profile-avatar--preview">
              {avatarDraft ? <img src={avatarDraft} alt="头像预览" /> : <span>1</span>}
            </div>
            <label className="se-btn se-avatar-upload-btn">
              <RefreshCw size={13} strokeWidth={2} />
              上传头像
              <input type="file" accept="image/jpeg,image/png" hidden onChange={onPickAvatar} />
            </label>
            <div className="se-avatar-dialog-tip">支持 jpg、png 格式图片</div>
          </div>
        </Modal>
      ) : null}

      {computeOpen ? <ComputeDetailDialog onClose={() => setComputeOpen(false)} /> : null}
    </div>
  );
}
