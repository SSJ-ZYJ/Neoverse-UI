<script setup lang="ts">
import {
  type FileUploadItem,
  UiBadge,
  UiButton,
  UiCard,
  UiField,
  UiFileUpload,
  UiGrid,
  UiInput,
  UiOTPInput,
  UiStack,
  UiTabs,
} from '@neoverse-ui/vue';
import { computed, nextTick, ref, useId as vueId } from 'vue';
import { type Locale, localize, localized } from '../../../content/playground-content';

const props = defineProps<{ locale: Locale }>();
const mode = ref<'sign-in' | 'verify' | 'profile'>('sign-in');
const steps = ref<HTMLElement>();
const emailId = vueId();
const passwordId = vueId();
const email = ref('alex@example.com');
const password = ref('');
const otpCode = ref('');
const attachments = ref<FileUploadItem[]>([]);
const attemptedSignIn = ref(false);
const attemptedCode = ref(false);
const passwordReady = computed(() => password.value.length >= 8);
const codeReady = computed(() => otpCode.value.length === 6);
const passwordError = computed(() => attemptedSignIn.value && !passwordReady.value);
const codeError = computed(() => attemptedCode.value && !codeReady.value);
const tabs = computed(() => [
  { value: 'sign-in', label: localize(localized('Sign in', '登录'), props.locale) },
  { value: 'verify', label: localize(localized('Code', '验证码'), props.locale) },
  { value: 'profile', label: localize(localized('Files', '附件'), props.locale) },
]);
const copy = computed(() =>
  props.locale === 'zh'
    ? {
        label: '登录流程',
        title: '加入 Atlas 工作区',
        email: '示例邮箱',
        password: '示例密码',
        passwordHint: '请使用虚构密码，至少 8 个字符。',
        passwordError: '密码不足 8 个字符，请补全。',
        next: '继续验证',
        code: '6 位验证码',
        codeHint: '输入或粘贴任意 6 位数字，无需接收短信。',
        codeError: '请填写全部 6 位数字。',
        digit: '第',
        verify: '校验并继续',
        upload: '添加示例附件',
        uploadHint: '最多 2 个 PNG、JPG 或 PDF，每个不超过 2 MB。',
        browse: '选择文件',
        remove: '移除',
        summary: '本地校验',
        ready: '符合要求',
        idle: '未填写',
        reset: '重新开始',
        note: '可单独体验任一步骤。此处只检查格式，不会登录账号或上传文件。',
      }
    : {
        label: 'Sign-in steps',
        title: 'Join the Atlas workspace',
        email: 'Example email',
        password: 'Sample password',
        passwordHint: 'Use a made-up password with at least 8 characters.',
        passwordError: 'Enter at least 8 characters.',
        next: 'Continue to verification',
        code: '6-digit code',
        codeHint: 'Enter or paste any six digits. No text message is needed.',
        codeError: 'Enter all six digits.',
        digit: 'digit',
        verify: 'Verify and continue',
        upload: 'Add sample attachments',
        uploadHint: 'Up to two PNG, JPG, or PDF files of 2 MB each.',
        browse: 'Choose files',
        remove: 'Remove',
        summary: 'Local checks',
        ready: 'Valid',
        idle: 'Empty',
        reset: 'Start over',
        note: 'Try the steps in any order. This only checks format and never signs in or uploads files.',
      },
);

async function goTo(step: typeof mode.value) {
  mode.value = step;
  await nextTick();
  steps.value?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
}

function submitSignIn() {
  attemptedSignIn.value = true;
  if (passwordReady.value) void goTo('verify');
  else document.getElementById(passwordId)?.focus();
}

function submitCode() {
  attemptedCode.value = true;
  if (codeReady.value) void goTo('profile');
}

function reset() {
  attemptedSignIn.value = false;
  attemptedCode.value = false;
  email.value = 'alex@example.com';
  password.value = '';
  otpCode.value = '';
  attachments.value = [];
  void goTo('sign-in');
}
</script>

<template>
  <UiCard class="mx-auto w-full max-w-reading-wide" data-composition-scene="forms-auth">
    <UiGrid min-column-width="20rem" :gap="6">
      <UiStack :gap="4" data-forms-panel="primary">
        <h3 class="text-subtitle font-heading text-primary">{{ copy.title }}</h3>
        <div ref="steps">
          <UiTabs
            v-model="mode"
            :options="tabs"
            v-bind="{ ariaLabel: copy.label }"
            v-slot="{ value }"
          >
            <form v-if="value === 'sign-in'" class="grid gap-4" @submit.prevent="submitSignIn">
              <UiField :control-id="emailId" :label="copy.email" required>
                <template #default="{ controlAttrs }">
                  <UiInput
                    v-model="email"
                    v-bind="controlAttrs"
                    type="email"
                    autocomplete="username"
                  />
                </template>
              </UiField>
              <UiField
                :control-id="passwordId"
                :label="copy.password"
                :description="copy.passwordHint"
                :validation="passwordError ? 'error' : 'none'"
                required
              >
                <template #default="{ controlAttrs }">
                  <UiInput
                    v-model="password"
                    v-bind="controlAttrs"
                    type="password"
                    autocomplete="new-password"
                    :validation="passwordError ? 'error' : 'none'"
                  />
                </template>
                <template v-if="passwordError" #message
                  ><span role="alert">{{ copy.passwordError }}</span></template
                >
              </UiField>
              <UiButton type="submit" variant="primary" stretch>{{ copy.next }}</UiButton>
            </form>
            <form
              v-else-if="value === 'verify'"
              class="@container grid gap-4"
              @submit.prevent="submitCode"
            >
              <UiField
                :label="copy.code"
                :description="copy.codeHint"
                :validation="codeError ? 'error' : 'none'"
                required
              >
                <template #default="{ controlAttrs }">
                  <UiOTPInput
                    v-model="otpCode"
                    class="@max-[17.5rem]:grid @max-[17.5rem]:grid-cols-[repeat(3,max-content)]"
                    :length="6"
                    :digit-label="copy.digit"
                    :aria-label="copy.code"
                    :aria-describedby="controlAttrs['aria-describedby']"
                    :validation="codeError ? 'error' : 'none'"
                  />
                </template>
                <template v-if="codeError" #message
                  ><span role="alert">{{ copy.codeError }}</span></template
                >
              </UiField>
              <UiButton type="submit" variant="primary" stretch>{{ copy.verify }}</UiButton>
            </form>
            <UiFileUpload
              v-else
              v-model="attachments"
              accept="image/png,image/jpeg,.png,.jpg,.jpeg,.pdf"
              :max-size="2 * 1024 * 1024"
              :max-files="2"
              multiple
              :label="copy.upload"
              :description="copy.uploadHint"
              :button-label="copy.browse"
              :remove-label="copy.remove"
            />
          </UiTabs>
        </div>
      </UiStack>
      <UiStack :gap="4" data-forms-panel="status">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-label-lg font-label text-primary">{{ copy.summary }}</h3>
          <UiButton variant="ghost" size="sm" @click="reset">{{ copy.reset }}</UiButton>
        </div>
        <p class="text-body-sm text-secondary">{{ copy.note }}</p>
        <dl
          class="grid grid-cols-[1fr_auto] items-center gap-3 text-body-sm text-secondary"
          aria-live="polite"
        >
          <dt>{{ copy.password }}</dt>
          <dd class="justify-self-end">
            <UiBadge :variant="passwordReady ? 'success' : 'neutral'" size="sm">
              {{ passwordReady ? copy.ready : password ? `${password.length} / 8` : copy.idle }}
            </UiBadge>
          </dd>
          <dt>{{ copy.code }}</dt>
          <dd class="justify-self-end">
            <UiBadge :variant="codeReady ? 'success' : 'neutral'" size="sm"
              >{{ otpCode.length }} / 6</UiBadge
            >
          </dd>
          <dt>{{ copy.upload }}</dt>
          <dd class="justify-self-end">
            <UiBadge size="sm">{{ attachments.length }} / 2</UiBadge>
          </dd>
        </dl>
      </UiStack>
    </UiGrid>
  </UiCard>
</template>
