# GeoPlan: Geometric Foundation Model as a Planner

[Zanming Huang](https://tzmhuang.github.io)<sup>1</sup>,
[Zixun Huang](https://zixunh.github.io)<sup>2</sup>,
[Cho-Ying Wu](https://choyingw.github.io/)<sup>2</sup>,
[Jinsu Yoo](https://jinsuyoo.info/)<sup>1</sup>,
[Hengyuan Zhang](https://henryzhangzhy.github.io/)<sup>2</sup>,
[Zheda Mai](https://zheda-mai.github.io/)<sup>3</sup>,
[Xinyu Huang](https://scholar.google.com/citations?user=cL4bNBwAAAAJ&hl=en)<sup>2</sup>,
[Wei-Lun Chao](https://sites.google.com/view/wei-lun-harry-chao)<sup>1</sup>,
[Liu Ren](https://www.liu-ren.com/)<sup>2</sup>

<sup>1</sup>Boston University, <sup>2</sup>Bosch Research, <sup>3</sup>The Ohio State University

[![Project Page](https://img.shields.io/badge/Project-Page-blue)](https://tzmhuang.github.io/geoplan)
[![arXiv](https://img.shields.io/badge/arXiv-2612.41410-b31b1b?logo=arxiv)](https://arxiv.org/abs/2612.41410)

> 🚧 **Under construction.** We are preparing the code and checkpoints for release. Please check back soon.

## Abstract

We propose GeoPlan, a simple approach that directly adapts the geometric foundation model (GFM) VGGT-Ω into an effective end-to-end planner. By reusing the GFM's cross-frame processing and camera-pose prediction capabilities, GeoPlan generates future trajectories without an additional planning head. Specifically, we introduce learnable prompts as placeholders for future image frames, enabling the GFM to predict the corresponding camera poses, which form a planned trajectory after scale recovery and coordinate transformation. Architectural compatibility with the original GFM further enables privileged self-distillation from its reconstructions of future frames, improving planning and enabling pre-training on unposed in-the-wild driving videos. Experiments on both open-loop and closed-loop benchmarks demonstrate competitive planning performance, strong label efficiency, and favorable scaling with video pre-training data across trajectory-label budgets.


## Citation

```bibtex
@misc{huang2026geoplan,
  title = {{GeoPlan}: Geometric Foundation Model as a Planner},
  author = {Zanming Huang and Zixun Huang and Cho-Ying Wu and Jinsu Yoo and Hengyuan Zhang and Zheda Mai and Xinyu Huang and Wei-Lun Chao and Liu Ren},
  year = {2026},
  eprint = {2612.41410},
  archivePrefix = {arXiv},
  primaryClass = {cs.CV},
  url = {https://arxiv.org/abs/2612.41410}
}
```

## License

To be determined.
