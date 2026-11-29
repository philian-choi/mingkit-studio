import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { Episode } from '@/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { episode, allEpisodes }: { episode: Episode; allEpisodes: Episode[] } = body;

    if (!episode || !allEpisodes) {
      return NextResponse.json({ error: '대본 정보가 누락되었습니다.' }, { status: 400 });
    }

    const githubToken = process.env.GITHUB_TOKEN;
    const repoOwner = process.env.GITHUB_REPO_OWNER || 'philian-choi';
    const repoName = process.env.GITHUB_REPO_NAME || 'mingkit-studio';
    const deployHookUrl = process.env.VERCEL_DEPLOY_HOOK_URL;

    let githubCommitSha: string | null = null;
    let localSaved = false;

    // 1. Local Filesystem Write (when running locally or in development)
    try {
      const dataFilePath = path.join(process.cwd(), 'data', 'episodes.json');
      await fs.writeFile(dataFilePath, JSON.stringify(allEpisodes, null, 2), 'utf-8');
      localSaved = true;

      // Also try to update ../episodes/ if accessible
      const parentEpDir = path.join(process.cwd(), '..', 'episodes');
      const mdFilename = `Ep${episode.number}.md`;
      const txtFilename = `Ep${episode.number}_narration.txt`;

      try {
        await fs.writeFile(path.join(parentEpDir, mdFilename), episode.markdown, 'utf-8');
        if (episode.narration) {
          await fs.writeFile(path.join(parentEpDir, txtFilename), episode.narration, 'utf-8');
        }
      } catch {
        // Parent folder may not exist in serverless environment
      }
    } catch (fsErr) {
      console.warn('Local file write skipped (likely serverless environment):', fsErr);
    }

    // 2. GitHub API Commit & Push (triggers automatic Vercel redeployment)
    let githubUpdated = false;
    let githubErrorMessage = '';

    if (githubToken) {
      try {
        const filePath = 'data/episodes.json';
        const getFileUrl = `https://api.github.com/repos/${repoOwner}/${repoName}/contents/${filePath}`;

        // Get current file SHA
        const getRes = await fetch(getFileUrl, {
          headers: {
            Authorization: `Bearer ${githubToken}`,
            Accept: 'application/vnd.github.v3+json',
            'User-Agent': 'Mingkit-Studio-App',
          },
        });

        let currentSha: string | undefined;
        if (getRes.ok) {
          const fileData = await getRes.json();
          currentSha = fileData.sha;
        }

        const commitMessage = `밍킷 대본 업데이트 [Ep${episode.number}] ${episode.title}`;
        const contentBase64 = Buffer.from(JSON.stringify(allEpisodes, null, 2)).toString('base64');

        const putRes = await fetch(getFileUrl, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${githubToken}`,
            Accept: 'application/vnd.github.v3+json',
            'Content-Type': 'application/json',
            'User-Agent': 'Mingkit-Studio-App',
          },
          body: JSON.stringify({
            message: commitMessage,
            content: contentBase64,
            sha: currentSha,
            branch: 'main',
          }),
        });

        if (putRes.ok) {
          const putData = await putRes.json();
          githubCommitSha = putData.commit?.sha || null;
          githubUpdated = true;
        } else {
          const errData = await putRes.json();
          githubErrorMessage = errData.message || 'GitHub 커밋 실패';
          console.error('GitHub API Commit Error:', errData);
        }
      } catch (ghErr: any) {
        githubErrorMessage = ghErr.message || 'GitHub 네트워크 에러';
        console.error('GitHub Commit Exception:', ghErr);
      }
    }

    // 3. Trigger Vercel Deploy Hook if configured
    let deployHookTriggered = false;
    if (deployHookUrl) {
      try {
        const hookRes = await fetch(deployHookUrl, { method: 'POST' });
        if (hookRes.ok) {
          deployHookTriggered = true;
        }
      } catch (hookErr) {
        console.error('Vercel Deploy Hook Exception:', hookErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: githubUpdated 
        ? `GitHub 커밋 완료 (${githubCommitSha?.slice(0, 7)}) 및 Vercel 자동 배포가 트리거되었습니다.`
        : localSaved
        ? '로컬 파일에 성공적으로 저장되었습니다.'
        : '브라우저 캐시 및 서버 상태에 저장되었습니다.',
      githubUpdated,
      githubCommitSha,
      deployHookTriggered,
      localSaved,
      warning: !githubToken ? 'GITHUB_TOKEN 환경변수가 설정되지 않아 로컬/브라우저에만 저장되었습니다.' : (githubErrorMessage || undefined),
    });
  } catch (error: any) {
    console.error('Error saving script:', error);
    return NextResponse.json({ error: error.message || '저장 중 오류 발생' }, { status: 500 });
  }
}
