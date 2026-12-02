<template>
  <form ref="formRef" class="form-container px-1" @submit.prevent="emitSave">
    <AppInput
      v-model="localForm.title"
      label="Task Title / Work Description"
      placeholder="Deskripsi pekerjaan..."
      required
      no-margin
    />

    <div class="row g-2">
      <div class="col-md-6">
        <AppSelect
          v-model="localForm.assignee_id"
          label="Assignee"
          no-margin
        >
          <option :value="null">-- Pilih Assignee --</option>
          <option v-for="user in users" :key="user.id" :value="user.id">
            {{ user.name }}
          </option>
        </AppSelect>
      </div>
      <div class="col-md-6">
        <AppSelect
          v-model="localForm.reporter_id"
          label="Reporter"
          no-margin
        >
          <option :value="null">-- Pilih Reporter --</option>
          <option v-for="user in users" :key="user.id" :value="user.id">
            {{ user.name }}
          </option>
        </AppSelect>
      </div>
    </div>

    <div class="row g-2">
      <div class="col-4">
        <NumberInput
          v-model="localForm.story_points"
          label="Points"
          placeholder="Points..."
          required
          no-margin
        />
      </div>
      <div class="col-4">
        <AppSelect
          v-model="localForm.priority"
          label="Priority"
          :options="['Highest', 'High', 'Medium', 'Low']"
          no-margin
        />
      </div>
      <div class="col-4">
        <AppSelect
          v-model="localForm.status"
          label="Status"
          :options="['TO DO', 'IN PROGRESS', 'DONE']"
          no-margin
        />
      </div>
    </div>

    <div class="row g-2">
      <div class="col-md-6">
        <AppInput
          v-model="localForm.due_date"
          label="Due Date"
          type="date"
          no-margin
        />
      </div>
      <div class="col-md-6">
        <AppInput
          v-model="localForm.label"
          label="Label"
          placeholder="e.g. env-staging, ui, backend"
          no-margin
        />
      </div>
    </div>

    <AppTextarea
      v-model="localForm.description"
      label="Description"
      :rows="3"
      placeholder="Tulis detail tugas..."
      no-margin
    />
  </form>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { UsersRepository } from '@/db/usersRepository'

const props = defineProps(['task'])
const emit = defineEmits(['save', 'cancel'])

const localForm = ref({ ...props.task })
const users = ref<any[]>([])
const formRef = ref<HTMLFormElement | null>(null)

watch(() => props.task, (newVal) => {
  localForm.value = { ...newVal }
}, { deep: true })

const fetchUsers = async () => {
  users.value = await UsersRepository.getAll()
}

const emitSave = () => {
  const plainData = JSON.parse(JSON.stringify(localForm.value))
  emit('save', plainData)
}

const submit = () => {
  if (formRef.value && formRef.value.reportValidity()) {
    emitSave()
  }
}

defineExpose({ submit })

onMounted(fetchUsers)
</script>
