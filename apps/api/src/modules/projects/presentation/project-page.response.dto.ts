import { pageOf, type Page } from '../../../common/page.js';
import type { ProjectView } from '../application/project-repository.js';
import { ProjectResponseDto } from './project.response.dto.js';

export class ProjectPageResponseDto extends pageOf(
  ProjectResponseDto,
  'ProjectPageResponseDto',
) {
  static from(page: Page<ProjectView>): ProjectPageResponseDto {
    return Object.assign(new ProjectPageResponseDto(), {
      items: page.items.map((item) => ProjectResponseDto.from(item)),
      nextCursor: page.nextCursor,
    });
  }
}
