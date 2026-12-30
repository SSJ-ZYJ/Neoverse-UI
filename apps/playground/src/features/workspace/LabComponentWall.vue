<script setup lang="ts">
import {
  UiAvatar,
  UiBadge,
  UiButton,
  UiCard,
  UiCheckbox,
  UiField,
  UiInput,
  UiProgress,
  UiSlider,
  UiStatCard,
  UiStatusIndicator,
  UiSurface,
  UiSwitch,
  UiTag,
  UiTimeline,
} from '@neoverse-ui/vue';
import { type Locale, localized } from '../../content/locale';
import LabIcon from './LabIcon.vue';

defineProps<{ locale: Locale }>();

const tasks = [
  localized('Review copy', '校对文案'),
  localized('Export icons', '导出图标'),
  localized('Share preview', '分享预览'),
];
const builds = [
  { name: 'Web', counts: [12, 18, 9, 24, 16, 28, 32] },
  { name: 'Docs', counts: [8, 10, 18, 12, 22, 16, 22] },
  { name: 'Studio', counts: [6, 12, 16, 8, 16, 12, 14] },
];
const people = [
  { name: 'Maya Chen', role: localized('Designer', '设计师') },
  { name: 'Alex Kim', role: localized('Developer', '开发者') },
  { name: 'Sam Lee', role: localized('Editor', '编辑') },
];
</script>

<template>
  <div class="component-wall" aria-hidden="true" inert>
    <div class="component-wall__columns">
      <div class="component-wall__column">
        <UiCard class="component-wall__card">
          <span class="text-secondary">{{ localized('Cloud storage', '云端存储')[locale] }}</span>
          <strong class="component-wall__value">68.4 GB</strong>
          <UiProgress :value="68" :aria-label="localized('Storage used', '已用空间')[locale]" />
          <div class="component-wall__row text-secondary">
            <span>68%</span><span>100 GB</span>
          </div>
        </UiCard>
        <UiCard class="component-wall__card">
          <div class="component-wall__row">
            <strong>{{ localized('Tasks', '今日任务')[locale] }}</strong>
            <UiBadge>2 / 3</UiBadge>
          </div>
          <UiCheckbox v-for="(task, index) in tasks" :key="task.en" :model-value="index < 2">
            {{ task[locale] }}
          </UiCheckbox>
        </UiCard>
        <UiStatCard :label="localized('Bandwidth', '网络流量')[locale]" :value="1.6" unit="TB" />
      </div>
      <div class="component-wall__column">
        <UiCard class="component-wall__card">
          <div class="component-wall__row">
            <strong>{{ localized('Notifications', '通知设置')[locale] }}</strong>
            <LabIcon name="sliders" />
          </div>
          <UiSwitch :model-value="true">{{ localized('Mentions', '提及我')[locale] }}</UiSwitch>
          <UiSwitch :model-value="false">{{ localized('Replies', '评论回复')[locale] }}</UiSwitch>
          <UiSlider :model-value="65" :label="localized('Volume', '提示音量')[locale]" show-value />
        </UiCard>
        <UiCard class="component-wall__card">
          <div class="component-wall__row">
            <strong>{{ localized('Build activity', '构建动态')[locale] }}</strong>
            <UiBadge>{{ localized('Last 7 days', '近 7 天')[locale] }}</UiBadge>
          </div>
          <UiSurface
            v-for="project in builds"
            :key="project.name"
            surface="auto"
            class="component-wall__row component-wall__build"
          >
            <div>
              <strong>{{ project.name }}</strong>
              <div class="text-secondary">
                {{ project.counts.reduce((a, b) => a + b) }}
                {{ localized('builds', '次构建')[locale] }}
              </div>
            </div>
            <div class="component-wall__bars">
              <span
                v-for="(count, day) in project.counts"
                :key="day"
                :style="{ height: `${(count / 32) * 100}%` }"
              />
            </div>
          </UiSurface>
        </UiCard>
      </div>
      <div class="component-wall__column">
        <UiCard class="component-wall__card">
          <strong>{{ localized('Invite a teammate', '邀请成员')[locale] }}</strong>
          <UiField :label="localized('Email address', '电子邮箱')[locale]">
            <template #default="{ controlAttrs }">
              <UiInput v-bind="controlAttrs" model-value="alex@example.com" readonly />
            </template>
          </UiField>
          <UiField :label="localized('Workspace', '工作空间')[locale]">
            <template #default="{ controlAttrs }">
              <UiInput v-bind="controlAttrs" model-value="Design Studio" readonly />
            </template>
          </UiField>
          <UiButton stretch>
            <template #leading><LabIcon name="mail" /></template>
            {{ localized('Send invitation', '发送邀请')[locale] }}
          </UiButton>
        </UiCard>
        <UiCard class="component-wall__card">
          <strong>{{ localized('Project labels', '项目标签')[locale] }}</strong>
          <div class="component-wall__tags">
            <UiTag v-for="tag in ['Vue', 'React', 'TypeScript', 'CSS']" :key="tag">{{ tag }}</UiTag>
          </div>
        </UiCard>
      </div>
      <div class="component-wall__column">
        <UiCard class="component-wall__card">
          <div class="component-wall__row">
            <strong>{{ localized('Team members', '团队成员')[locale] }}</strong>
            <UiStatusIndicator status="success">{{
              localized('Online', '在线')[locale]
            }}</UiStatusIndicator>
          </div>
          <div v-for="person in people" :key="person.name" class="component-wall__member">
            <UiAvatar :name="person.name" shape="circle" />
            <div>
              <strong>{{ person.name }}</strong>
              <div class="text-secondary">{{ person.role[locale] }}</div>
            </div>
            <LabIcon name="chevron" />
          </div>
        </UiCard>
        <UiCard class="component-wall__card">
          <strong>{{ localized('Activity', '最近动态')[locale] }}</strong>
          <UiTimeline
            :items="[
              { id: 'draft', title: localized('Draft saved', '草稿已保存')[locale], time: '09:30' },
              {
                id: 'review',
                title: localized('Review requested', '已发起评审')[locale],
                time: '10:15',
              },
            ]"
          />
        </UiCard>
      </div>
      <div class="component-wall__column">
        <UiStatCard
          :label="localized('Response time', '响应时间')[locale]"
          :value="128"
          unit="ms"
          :trend="localized('Down 12% this week', '本周下降 12%')[locale]"
        />
        <UiCard class="component-wall__card">
          <div class="component-wall__row">
            <strong>{{ localized('Services', '服务状态')[locale] }}</strong>
            <LabIcon name="activity" />
          </div>
          <div v-for="service in ['API', 'Web', 'CDN']" :key="service" class="component-wall__row">
            <span>{{ service }}</span>
            <UiStatusIndicator status="success">{{
              localized('Healthy', '运行正常')[locale]
            }}</UiStatusIndicator>
          </div>
        </UiCard>
      </div>
    </div>
  </div>
</template>
