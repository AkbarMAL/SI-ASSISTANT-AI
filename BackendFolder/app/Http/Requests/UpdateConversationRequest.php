<?php

namespace App\Http\Requests;

use App\Models\Conversation;
use App\Models\Project;
use Illuminate\Foundation\Http\FormRequest;

class UpdateConversationRequest extends FormRequest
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

    /** @return array<string, array<int, string>> */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
        ];
    }
}
