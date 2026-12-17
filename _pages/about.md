---
permalink: /
title: "About me"
author_profile: true
redirect_from: 
  - /about/
  - /about.html
---

I am a third year PhD student at MaRS Lab, HKU, under the supervision of Prof. Fu Zhang. My research interests are: 3D/4D reconstruction and SLAM.

Experience
=========

- 2024/01 - Present: PhD Student at [MaRS-Lab](https://mars.hku.hk/), The University of Hong Kong.
- 2022/01 - 2023-12: 3D Reconstruction Algorithm Engineer, Huawei Technologies Co., Ltd.
  - VPS (AR Navigation)
  - 3D Reconstruction (NeRF/3DGS)
- 2018/09 - 2022/01: XR Soc Driver Engineer, Huawei Technologies Co., Ltd.
  - XR + Unity rendering engine design
  - XR headset driver development
  - XR soc driver development
- 2014/09 - 2018/06: B.Eng. in Information Engineering, Wuhan University of Technology.

Publication
======
- **[RA-L 2026 · Early Access] Cone-LIO: Cone Casting for Dynamic Point Removal in LiDAR-Inertial Odometry in Urban Environments**
  <br>
  **Yunfei Wan**, Jianheng Liu, Chunran Zheng, Jiarong Lin, and Fu Zhang
  <br>
  [IEEE Xplore](https://ieeexplore.ieee.org/document/11844214),
  [arXiv](https://arxiv.org/abs/2612.20116),
  {% include publication-code.html repo="hku-mars/Cone-LIO" label="GitHub" stars="23" as_of="2026-12-15" %}

- **SpaRV: Sparse Radiance Voxels for Scalable Geometrically Consistent LiDAR-Visual Mapping and Rendering**
  <br>
  Jianheng Liu, **Yunfei Wan**, Fangming Cheng, Xiangyu Hong, Zuhao Zou, Haotian Li, Longji Yin, Chunran Zheng, Jiarong Lin, and Fu Zhang
  <br>
  2026, [arXiv](https://arxiv.org/abs/2610.25665),
  {% include publication-code.html repo="hku-mars/SpaRV" stars="68" as_of="2026-12-14" %},
  [Project Page](https://jianhengliu.github.io/Projects/SpaRV/)

- **[IROS 2025] Mesh-Learner: Texturing Mesh with Spherical Harmonics**
  <br>
  **Yunfei Wan**, Jianheng Liu, Chunran Zheng, Jiarong Lin and Fu Zhang
  <br>
  [arXiv](https://arxiv.org/abs/2504.19938),
  {% include publication-code.html repo="hku-mars/Mesh-Learner" stars="35" as_of="2026-12-14" %}

- **[IROS 2025] GS-SDF: LiDAR-Augmented Gaussian Splatting and Neural SDF for Geometrically Consistent Rendering and Reconstruction**
  <br>
  Jianheng Liu, **Yunfei Wan**, Bowen Wang, Chunran Zheng, Jiarong Lin, and Fu Zhang
  <br>
  <a href="https://jianhengliu.github.io/Projects/GS-SDF/">GS-SDF</a>
- **[ICRA 2025] Neural Surface Reconstruction and Rendering for LiDAR-Visual Systems**
  <br>
  Jianheng Liu, Chunran Zheng, **Yunfei Wan**, Bowen Wang, Yixi Cai, Fu Zhang
  <br>
  <a href="https://jianhengliu.github.io/Projects/M2Mapping/">M2Mapping</a>

<script>
  document.querySelectorAll('.publication-code').forEach(link => {
    const stars = link.querySelector('.github-stars');
    fetch('https://api.github.com/repos' + link.pathname, { credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(response => response.ok ? response.json() : null)
      .then(repo => {
        if (!repo || !Number.isInteger(repo.stargazers_count)) return;
        stars.querySelector('.count').textContent = repo.stargazers_count;
        stars.title = repo.stargazers_count + ' GitHub stars';
      })
      .catch(() => { /* Keep the dated snapshot when GitHub is unavailable. */ });
  });
</script>

{% include homepage-visit.html %}
