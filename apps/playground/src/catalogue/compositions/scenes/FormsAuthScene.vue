<script setup lang="ts">
import {
  type FileUploadItem,
  presence,
  type TabOption,
  UiBadge,
  UiButton,
  UiCard,
  UiCheckbox,
  UiCollapse,
  UiField,
  UiFileUpload,
  UiGrid,
  UiInput,
  UiNotice,
  UiOTPInput,
  UiStack,
  UiTabs,
} from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import type { Locale } from '../../../content/playground-content';

const props = defineProps<{ locale: Locale }>();

const mode = ref<'sign-in' | 'verify' | 'profile'>('sign-in');
const steps = ref<HTMLElement | null>(null);
const email = ref('alex@neoverse.dev');
const password = ref('');
const remember = ref(true);
const otpCode = ref('');
const attachments = ref<FileUploadItem[]>([]);
const feedback = ref<{ variant: 'success' | 'danger'; message: string } | null>(null);

const copy = computed(() =>
  props.locale === 'zh'
    ? {
        tabsLabel: '认证与表单步骤',
        tabs: [
          { value: 'sign-in', label: '账户登录' },
          { value: 'verify', label: '二次验证' },
          { value: 'profile', label: '资料附件' },
        ] as readonly TabOption[],
        emailLabel: '工作邮箱',
        passwordLabel: '访问密码',
        passwordHint: '至少 8 位字符（仅本地状态校验）。',
        remember: '在此设备保持登录状态',
        signInSubmit: '验证登录表单',
        otpLabel: '6 位一次性验证码',
        otpHint: '支持粘贴 6 位数字自动分发。',
        verifySubmit: '校验验证码',
        uploadLabel: '身份凭证或头像上传',
        uploadDesc: '支持 PNG、JPG、PDF，最大 2 MB。',
        reset: '清空反馈',
        invalidPassword: '请输入至少 8 位密码后再提交。',
        signedIn: '登录表单本地校验通过，无网络请求发出。',
        invalidOtp: '请输入完整的 6 位验证码。',
        verified: '验证码格式校验通过。',
        statusTitle: '本地校验状态',
        statusIdle: '表单状态仅在本地校验，切换标签或提交即可实时更新检查项。',
        statusPassword: '密码强度',
        statusOtp: '验证码位数',
        statusFiles: '待传附件',
        ready: '就绪',
        pending: '待补全',
      }
    : {
        tabsLabel: 'Authentication and form steps',
        tabs: [
          { value: 'sign-in', label: 'Sign in' },
          { value: 'verify', label: '2FA verify' },
          { value: 'profile', label: 'Attachments' },
        ] as readonly TabOption[],
        emailLabel: 'Work email',
        passwordLabel: 'Password',
        passwordHint: 'At least 8 characters (local validation only).',
        remember: 'Keep this workspace signed in',
        signInSubmit: 'Validate sign-in',
        otpLabel: '6-digit verification code',
        otpHint: 'Supports pasting a full 6-digit code.',
        verifySubmit: 'Verify code',
        uploadLabel: 'Verification document or avatar',
        uploadDesc: 'PNG, JPG, or PDF up to 2 MB.',
        reset: 'Clear notice',
        invalidPassword: 'Enter at least 8 characters before submitting.',
        signedIn: 'Sign-in form validated locally with no network request.',
        invalidOtp: 'Enter all 6 digits of the verification code.',
        verified: 'Verification code format validated.',
        statusTitle: 'Local validation status',
        statusIdle:
          'All checks run locally with no network calls; switch tabs or submit to update status.',
        statusPassword: 'Password length',
        statusOtp: 'OTP digits',
        statusFiles: 'Queued files',
        ready: 'Ready',
        pending: 'Pending',
      },
);

const activeTabLabel = computed(
  () => copy.value.tabs.find((tab) => tab.value === mode.value)?.label ?? mode.value,
);
const passwordReady = computed(() => password.value.trim().length >= 8);
const otpReady = computed(() => otpCode.value.length >= 6);

const passwordValidation = computed(() =>
  feedback.value?.variant === 'danger' && mode.value === 'sign-in' ? 'error' : 'none',
);

function clearFeedback(): void {
  steps.value?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
  feedback.value = null;
}

function submitSignIn(): void {
  if (!passwordReady.value) {
    feedback.value = { variant: 'danger', message: copy.value.invalidPassword };
    return;
  }
  feedback.value = { variant: 'success', message: copy.value.signedIn };
}

function submitOtp(): void {
  if (!otpReady.value) {
    feedback.value = { variant: 'danger', message: copy.value.invalidOtp };
    return;
  }
  feedback.value = { variant: 'success', message: copy.value.verified };
}
</script>

<template>
  <UiGrid
    :columns="{ base: 1, lg: 2 }"
    :gap="4"
    align="stretch"
    data-composition-scene="forms-auth"
  >
    <UiCard class="h-full" data-forms-panel="primary">
      <UiStack :gap="4">
        <div ref="steps">
          <UiTabs v-model="mode" :options="copy.tabs" :ariaLabel="copy.tabsLabel" variant="pill" />
        </div>

        <div class="min-w-0">
          <UiCollapse :open="mode === 'sign-in'">
            <form class="grid gap-4" @submit.prevent="submitSignIn">
              <UiField :label="copy.emailLabel" required>
                <template #default="{ controlAttrs }">
                  <UiInput
                    v-model="email"
                    v-bind="controlAttrs"
                    type="email"
                    autocomplete="email"
                  />
                </template>
              </UiField>

              <UiField
                :label="copy.passwordLabel"
                :description="copy.passwordHint"
                :validation="passwordValidation"
                required
              >
                <template #default="{ controlAttrs }">
                  <UiInput
                    v-model="password"
                    v-bind="controlAttrs"
                    type="password"
                    autocomplete="current-password"
                    :validation="passwordValidation"
                  />
                </template>
              </UiField>

              <UiCheckbox v-model="remember">{{ copy.remember }}</UiCheckbox>
              <UiStack direction="row" :gap="2" justify="end">
                <UiButton type="submit" variant="primary">{{ copy.signInSubmit }}</UiButton>
              </UiStack>
            </form>
          </UiCollapse>

          <UiCollapse :open="mode === 'verify'">
            <form class="grid gap-4" @submit.prevent="submitOtp">
              <UiField :label="copy.otpLabel" :description="copy.otpHint" required>
                <UiOTPInput
                  v-model="otpCode"
                  :length="6"
                  :group-size="3"
                  separator="-"
                  :aria-label="copy.otpLabel"
                />
              </UiField>
              <UiStack direction="row" :gap="2" justify="end">
                <UiButton type="submit" variant="primary">{{ copy.verifySubmit }}</UiButton>
              </UiStack>
            </form>
          </UiCollapse>

          <UiCollapse :open="mode === 'profile'">
            <UiFileUpload
              v-model="attachments"
              accept="image/*,.pdf"
              :max-size="2 * 1024 * 1024"
              :max-files="2"
              multiple
              :label="copy.uploadLabel"
              :description="copy.uploadDesc"
            />
          </UiCollapse>
        </div>
      </UiStack>
    </UiCard>

    <UiCard class="h-full" data-forms-panel="status">
      <UiStack :gap="4" class="h-full">
        <div class="flex items-center justify-between gap-2">
          <h4 class="text-subtitle font-heading text-primary">{{ copy.statusTitle }}</h4>
          <UiBadge variant="info" size="sm" class="shrink-0">{{ activeTabLabel }}</UiBadge>
        </div>

        <UiStack :gap="2">
          <div class="flex items-center justify-between gap-2 text-body-sm">
            <span class="text-secondary">{{ copy.statusPassword }}</span>
            <UiBadge :variant="passwordReady ? 'success' : 'neutral'" size="sm">
              {{ passwordReady ? copy.ready : `${password.trim().length} / 8` }}
            </UiBadge>
          </div>
          <div class="flex items-center justify-between gap-2 text-body-sm">
            <span class="text-secondary">{{ copy.statusOtp }}</span>
            <UiBadge :variant="otpReady ? 'success' : 'neutral'" size="sm">
              {{ otpCode.length }}
              / 6
            </UiBadge>
          </div>
          <div class="flex items-center justify-between gap-2 text-body-sm">
            <span class="text-secondary">{{ copy.statusFiles }}</span>
            <UiBadge :variant="attachments.length > 0 ? 'info' : 'neutral'" size="sm">
              {{ attachments.length }}
              / 2
            </UiBadge>
          </div>
        </UiStack>

        <div class="flex grow flex-col">
          <UiNotice :variant="feedback?.variant ?? 'info'" role="status">
            <div class="grid">
              <Transition name="nv">
                <span
                  :key="feedback?.message ?? copy.statusIdle"
                  v-bind="presence('fade')"
                  class="col-start-1 row-start-1"
                  style="--neoverse-motion-enter-delay: var(--neoverse-motion-exit-duration);"
                >
                  {{ feedback?.message ?? copy.statusIdle }}
                </span>
              </Transition>
            </div>
          </UiNotice>
          <UiCollapse :open="feedback !== null" class="mt-auto">
            <div class="flex justify-end pt-4">
              <UiButton variant="ghost" size="sm" @click="clearFeedback">
                {{ copy.reset }}
              </UiButton>
            </div>
          </UiCollapse>
        </div>
      </UiStack>
    </UiCard>
  </UiGrid>
</template>
