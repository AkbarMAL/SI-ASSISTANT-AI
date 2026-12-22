<?php

namespace App\Http\Requests;

use App\Models\Conversation;
use App\Models\Project;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMessageRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $project = $this->route('project');
        $conversation = $this->route('conversation');

        return $project instanceof Project
            && $conversation instanceof Conversation
            && $this->user()?->id === $project->user_id
            && $conversation->project_id === $project->id;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        $project = $this->route('project');

        abort_unless($project instanceof Project, 404);

        return [
            'content' => ['required', 'string', 'max:50000'],
            'role' => ['sometimes', Rule::in(['user'])],
            'attachment_ids' => ['sometimes', 'array', 'max:10'],
            'attachment_ids.*' => [
                'integer',
                'distinct',
                Rule::exists('project_files', 'id')->where('project_id', $project->id),
            ],
        ];
    }
}
